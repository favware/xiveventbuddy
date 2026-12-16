import { getSignupLabelKey } from '#lib/util/signupLabels';
import type { EventInstance, Jobs, Roles } from '#lib/generated/prisma-client/client';
import { UpdateEmbedPayloadOrigin, XIVEventBuddyEvents } from '#lib/util/constants';
import { XIVEventBuddyEmojis } from '#lib/util/emojis';
import { formatJobUpdateMessage } from '#lib/util/functions/formatJobUpdateMessage';
import { findSignupInstance, saveSignup } from '#lib/util/functions/saveSignup';
import { commentButtons, showCommentModal } from '#lib/util/functions/signupComment';
import { shareSignup, type SignupComment } from '#lib/util/functions/signupThread';
import { container } from '@sapphire/framework';
import { resolveKey } from '@sapphire/plugin-i18next';
import { inlineCode, MessageFlags, type ButtonInteraction, type InteractionEditReplyOptions, type ModalSubmitInteraction } from 'discord.js';

export async function prepareJobButtonReply(interaction: ButtonInteraction<'cached'>, role: Roles, job: Jobs): Promise<InteractionEditReplyOptions> {
	await interaction.deferReply({ flags: MessageFlags.Ephemeral });
	const [, eventId, instanceId] = interaction.customId.split('|');
	const instance = await findSignupInstance(eventId, interaction.guildId, { id: instanceId });
	if (!instance) return { content: await resolveKey(interaction, 'interactionHandlers:signupUnavailable') };

	return updateSignup(interaction, instance, role, job);
}

export async function prepareRoleButtonReply(interaction: ButtonInteraction<'cached'>, role: Roles): Promise<InteractionEditReplyOptions | null> {
	const [, eventId] = interaction.customId.split('|');
	const needsReason = role === 'Absence' || role === 'Late';
	if (!needsReason) await interaction.deferReply({ flags: MessageFlags.Ephemeral });

	const instance = await findSignupInstance(eventId, interaction.guildId, { messageId: interaction.message.id });

	if (needsReason && instance?.commentThreadId) {
		await showCommentModal(interaction, instance.id, role);
		return null;
	}

	if (!interaction.deferred) await interaction.deferReply({ flags: MessageFlags.Ephemeral });
	if (!instance) return { content: await resolveKey(interaction, 'interactionHandlers:signupUnavailable') };

	return updateSignup(interaction, instance, role, null);
}

export async function updateSignup(
	interaction: ButtonInteraction<'cached'> | ModalSubmitInteraction<'cached'>,
	instance: Pick<EventInstance, 'commentThreadId' | 'eventId' | 'id'> & SignupComment['instance'],
	role: Roles,
	job: Jobs | null,
	comment?: string
): Promise<InteractionEditReplyOptions> {
	await saveSignup(instance.id, interaction.user.id, role, job, comment);
	container.client.emit(XIVEventBuddyEvents.UpdateEmbed, {
		interaction,
		eventId: instance.eventId,
		guildId: interaction.guildId,
		origin: UpdateEmbedPayloadOrigin.JobOrRoleButtonClick
	});

	const warning = await shareSignup(interaction, instance.commentThreadId, comment ? { instance, signup: job ?? role, text: comment } : undefined);
	const content = job
		? await formatJobUpdateMessage(interaction, XIVEventBuddyEmojis[job], job)
		: await resolveKey(interaction, 'interactionHandlers:successfullyUpdatedStatus', {
				statusName: inlineCode(await resolveKey(interaction, getSignupLabelKey(role)))
			});
	const canAddComment = instance.commentThreadId && (job || role === 'Bench' || role === 'Late');
	return {
		content: warning ? `${content}\n${warning}` : content,
		components: canAddComment ? await commentButtons(interaction, instance.id) : []
	};
}
