import { CustomIdPrefixes } from '#lib/util/constants';
import { updateSignup } from '#lib/util/functions/handleJobOrRoleButtonClick';
import { signupCommentMaxLength } from '#lib/util/functions/signupComment';
import { shareSignup } from '#lib/util/functions/signupThread';
import { ApplyOptions } from '@sapphire/decorators';
import { InteractionHandler, InteractionHandlerTypes } from '@sapphire/framework';
import { resolveKey } from '@sapphire/plugin-i18next';
import { MessageFlags, type ModalSubmitInteraction } from 'discord.js';

@ApplyOptions<InteractionHandler.Options>({ interactionHandlerType: InteractionHandlerTypes.ModalSubmit })
export class ModalHandler extends InteractionHandler {
	public override parse(interaction: ModalSubmitInteraction<'cached'>) {
		const [action, instanceId, status] = interaction.customId.split('|');
		if (action !== CustomIdPrefixes.SignupComment || !instanceId || (status !== undefined && status !== 'Absence' && status !== 'Late'))
			return this.none();
		return this.some({ instanceId, status });
	}

	public override async run(interaction: ModalSubmitInteraction<'cached'>, { instanceId, status }: InteractionHandler.ParseResult<this>) {
		await interaction.deferReply({ flags: MessageFlags.Ephemeral });
		const comment = interaction.fields.getTextInputValue('comment').trim();
		if (!comment) return interaction.editReply(await resolveKey(interaction, 'interactionHandlers:commentRequired'));
		if (Array.from(comment).length > signupCommentMaxLength) {
			return interaction.editReply(await resolveKey(interaction, 'interactionHandlers:commentTooLong', { limit: signupCommentMaxLength }));
		}

		const instance = await this.container.prisma.eventInstance.findUnique({
			where: { id: instanceId, isDisabled: false, event: { allowComments: true, guildId: interaction.guildId } },
			select: {
				id: true,
				eventId: true,
				commentThreadId: true,
				dateTime: true,
				messageId: true,
				event: { select: { name: true, channelId: true } }
			}
		});
		if (!instance?.commentThreadId) return interaction.editReply(await resolveKey(interaction, 'interactionHandlers:signupUnavailable'));

		if (status === 'Absence' || status === 'Late') {
			return interaction.editReply(await updateSignup(interaction, instance, status, null, comment));
		}

		const [participant] = await this.container.prisma.participant.updateManyAndReturn({
			where: { eventInstanceId: instanceId, discordId: interaction.user.id },
			data: { comment },
			select: { job: true, role: true }
		});
		if (!participant) return interaction.editReply(await resolveKey(interaction, 'interactionHandlers:signupUnavailable'));

		const warning = await shareSignup(interaction, instance.commentThreadId, {
			instance,
			signup: participant.job ?? participant.role,
			text: comment
		});
		return interaction.editReply(warning ?? (await resolveKey(interaction, 'interactionHandlers:commentSaved')));
	}
}
