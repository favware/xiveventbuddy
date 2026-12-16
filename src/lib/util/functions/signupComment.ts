import { getSignupLabelKey } from '#lib/util/signupLabels';
import type { Roles } from '#lib/generated/prisma-client/client';
import { CustomIdPrefixes } from '#lib/util/constants';
import { resolveKey } from '@sapphire/plugin-i18next';
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputStyle, type BaseInteraction, type ButtonInteraction } from 'discord.js';

export type ReasonStatus = Extract<Roles, 'Absence' | 'Late'>;

export const signupCommentMaxLength = 500;

export async function commentButtons(interaction: BaseInteraction, instanceId: string) {
	const button = new ButtonBuilder()
		.setCustomId(`${CustomIdPrefixes.AddComment}|${instanceId}`)
		.setStyle(ButtonStyle.Secondary)
		.setEmoji('📝')
		.setLabel(await resolveKey(interaction, 'interactionHandlers:addComment'));
	return [new ActionRowBuilder<ButtonBuilder>().addComponents(button)];
}

export async function showCommentModal(
	interaction: ButtonInteraction<'cached'>,
	instanceId: string,
	status?: ReasonStatus,
	currentComment?: string | null
) {
	const title = status
		? await resolveKey(interaction, 'interactionHandlers:reasonForStatus', { status: await resolveKey(interaction, getSignupLabelKey(status)) })
		: await resolveKey(interaction, 'interactionHandlers:signupComment');
	const description = await resolveKey(interaction, 'interactionHandlers:sharedWithParticipants');
	const modal = new ModalBuilder()
		.setCustomId([CustomIdPrefixes.SignupComment, instanceId, status].filter(Boolean).join('|'))
		.setTitle(title)
		.addLabelComponents((label) =>
			label
				.setLabel(title)
				.setDescription(description)
				.setTextInputComponent((input) => {
					input.setCustomId('comment').setStyle(TextInputStyle.Paragraph).setRequired(true).setMaxLength(signupCommentMaxLength);
					return currentComment ? input.setValue(currentComment) : input;
				})
		);
	return interaction.showModal(modal);
}
