import { getSignupLabelKey } from '#lib/util/signupLabels';
import type { Event, EventInstance, Jobs, Roles } from '#lib/generated/prisma-client/client';
import { BrandingColors } from '#lib/util/constants';
import { XIVEventBuddyEmojis } from '#lib/util/emojis';
import { resolveOnErrorCodes } from '#lib/util/functions/resolveOnErrorCodes';
import { container } from '@sapphire/framework';
import { resolveKey } from '@sapphire/plugin-i18next';
import { differenceInMinutes } from 'date-fns';
import {
	bold,
	ChannelType,
	ContainerBuilder,
	escapeMarkdown,
	heading,
	hyperlink,
	MessageFlags,
	messageLink,
	PermissionFlagsBits,
	RESTJSONErrorCodes,
	subtext,
	TextDisplayBuilder,
	ThreadAutoArchiveDuration,
	time,
	TimestampStyles,
	userMention,
	type Channel,
	type RepliableInteraction,
	type TextChannel
} from 'discord.js';

export interface SignupComment {
	instance: Pick<EventInstance, 'dateTime' | 'messageId'> & { event: Pick<Event, 'channelId' | 'name'> };
	signup: Jobs | Roles;
	text: string;
}

const threadPermissionErrors = [RESTJSONErrorCodes.MissingAccess, RESTJSONErrorCodes.MissingPermissions];
const threadCleanupErrors = [RESTJSONErrorCodes.UnknownChannel, ...threadPermissionErrors];

export function canCreateSignupThread(channel: Channel | null): channel is TextChannel {
	return (
		channel?.type === ChannelType.GuildText &&
		channel.permissionsFor(channel.client.user)?.has([PermissionFlagsBits.CreatePrivateThreads, PermissionFlagsBits.SendMessagesInThreads]) ===
			true
	);
}

export async function withSignupThread<T>(
	event: Pick<Event, 'allowComments' | 'channelId' | 'leader' | 'name'>,
	eventEndsAt: Date,
	save: (threadId: string | null) => Promise<T>
): Promise<T> {
	if (!event.allowComments) return save(null);

	const channel = await resolveOnErrorCodes(container.client.channels.fetch(event.channelId), ...threadPermissionErrors);
	if (!canCreateSignupThread(channel)) return save(null);

	const thread = await resolveOnErrorCodes(
		channel.threads.create({
			name: event.name,
			type: ChannelType.PrivateThread,
			invitable: false,
			autoArchiveDuration: getAutoArchiveDuration(eventEndsAt)
		}),
		...threadPermissionErrors
	);
	if (!thread) return save(null);
	try {
		await thread.members.add(event.leader);
		return await save(thread.id);
	} catch (error) {
		if (thread.manageable) await resolveOnErrorCodes<Channel>(thread.delete(), ...threadCleanupErrors);
		throw error;
	}
}

function getAutoArchiveDuration(eventEndsAt: Date): ThreadAutoArchiveDuration {
	const minutesUntilEnd = differenceInMinutes(eventEndsAt, Date.now(), { roundingMethod: 'ceil' });
	if (minutesUntilEnd <= ThreadAutoArchiveDuration.OneDay) return ThreadAutoArchiveDuration.OneDay;
	if (minutesUntilEnd <= ThreadAutoArchiveDuration.ThreeDays) return ThreadAutoArchiveDuration.ThreeDays;
	return ThreadAutoArchiveDuration.OneWeek;
}

export async function closeSignupThread(threadId: string) {
	const thread = await resolveOnErrorCodes(container.client.channels.fetch(threadId, { force: true }), ...threadCleanupErrors);
	if (thread?.type !== ChannelType.PrivateThread || !thread.manageable || (thread.archived && thread.locked)) return;

	// Discord requires an archived thread to be made active before its lock can be changed.
	if (thread.archived) {
		const activeThread = await resolveOnErrorCodes(thread.edit({ archived: false, locked: true }), ...threadCleanupErrors);
		if (!activeThread) return;
	}

	await resolveOnErrorCodes(thread.edit({ archived: true, locked: true }), ...threadCleanupErrors);
}

export async function closeEventSignupThread(threadId: string | null) {
	if (!threadId) return true;

	try {
		await closeSignupThread(threadId);
		return true;
	} catch (error) {
		container.logger.warn('Retrying signup thread closure', threadId, error);
		await container.tasks.create(
			{ name: 'close-signup-thread', payload: { threadId } },
			{
				repeated: false,
				delay: 60_000,
				customJobOptions: { attempts: 8, backoff: { type: 'exponential', delay: 60_000 }, removeOnComplete: true }
			}
		);
		return false;
	}
}

export async function shareSignup(interaction: RepliableInteraction<'cached'>, threadId: string | null, comment?: SignupComment) {
	if (!threadId) return null;

	try {
		const thread = await interaction.guild.channels.fetch(threadId);
		if (thread?.type !== ChannelType.PrivateThread || thread.locked) throw new Error('The private signup thread is unavailable.');

		if (thread.archived && (await thread.setArchived(false)).locked) {
			// A disable can lock the thread between our fetch and the unarchive request.
			await closeEventSignupThread(threadId);
			throw new Error('The private signup thread was locked during signup.');
		}

		await thread.members.add(interaction.user.id);
		if (comment) {
			const card = await buildCommentCard(interaction, comment);
			await thread.send({ flags: MessageFlags.IsComponentsV2, components: [card], allowedMentions: { parse: [] } });
		}

		return null;
	} catch (error) {
		container.logger.error('Failed to share signup in thread', threadId, error instanceof Error ? error.message : error);
		return resolveKey(interaction, comment ? 'interactionHandlers:commentDeliveryFailed' : 'interactionHandlers:threadInviteFailed');
	}
}

async function buildCommentCard(interaction: RepliableInteraction<'cached'>, { instance, signup, text }: SignupComment) {
	const title = heading(await resolveKey(interaction, 'interactionHandlers:signupCommentTitle'), 3);
	const summary = await resolveKey(interaction, 'interactionHandlers:signupCommentSummary', {
		name: bold(escapeMarkdown(interaction.member.displayName)),
		signup: `${XIVEventBuddyEmojis[signup]} ${await resolveKey(interaction, getSignupLabelKey(signup))}`
	});
	const eventName = escapeMarkdown(instance.event.name);
	const eventLink = instance.messageId
		? hyperlink(eventName, messageLink(instance.event.channelId, instance.messageId, interaction.guildId))
		: eventName;
	const footer = subtext(`${userMention(interaction.user.id)} | ${eventLink} · ${time(instance.dateTime, TimestampStyles.LongDateShortTime)}`);

	return new ContainerBuilder()
		.setAccentColor(BrandingColors.Primary)
		.addTextDisplayComponents([title, summary, text, footer].map((line) => new TextDisplayBuilder().setContent(line)));
}
