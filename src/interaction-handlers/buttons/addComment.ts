import { CustomIdPrefixes } from '#lib/util/constants';
import { showCommentModal } from '#lib/util/functions/signupComment';
import { ApplyOptions } from '@sapphire/decorators';
import { InteractionHandler, InteractionHandlerTypes } from '@sapphire/framework';
import { resolveKey } from '@sapphire/plugin-i18next';
import { MessageFlags, type ButtonInteraction } from 'discord.js';

@ApplyOptions<InteractionHandler.Options>({ interactionHandlerType: InteractionHandlerTypes.Button })
export class ButtonHandler extends InteractionHandler {
	public override parse(interaction: ButtonInteraction<'cached'>) {
		const [action, instanceId] = interaction.customId.split('|');
		return action === CustomIdPrefixes.AddComment && instanceId ? this.some(instanceId) : this.none();
	}

	public override async run(interaction: ButtonInteraction<'cached'>, instanceId: string) {
		const signup = await this.container.prisma.participant.findUnique({
			where: {
				eventInstanceId_discordId: { eventInstanceId: instanceId, discordId: interaction.user.id },
				eventInstance: { isDisabled: false, commentThreadId: { not: null }, event: { guildId: interaction.guildId, allowComments: true } }
			},
			select: { comment: true }
		});
		if (!signup)
			return interaction.reply({
				content: await resolveKey(interaction, 'interactionHandlers:signupUnavailable'),
				flags: MessageFlags.Ephemeral
			});
		return showCommentModal(interaction, instanceId, undefined, signup.comment);
	}
}
