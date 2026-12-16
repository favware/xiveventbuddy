import { $Enums } from '#lib/generated/prisma-client/client';
import { CustomIdPrefixes, ErrorIdentifiers, UpdateEmbedPayloadOrigin, XIVEventBuddyEvents } from '#lib/util/constants';
import { XIVEventBuddyEmojis } from '#lib/util/emojis';
import { getSignupLabelKey } from '#lib/util/signupLabels';
import { findSignupInstance, saveSignup } from '#lib/util/functions/saveSignup';
import { commentButtons } from '#lib/util/functions/signupComment';
import { shareSignup } from '#lib/util/functions/signupThread';
import { ApplyOptions } from '@sapphire/decorators';
import { InteractionHandler, InteractionHandlerTypes, UserError } from '@sapphire/framework';
import { resolveKey } from '@sapphire/plugin-i18next';
import { inlineCode, MessageFlags, type StringSelectMenuInteraction } from 'discord.js';

export type PhantomJobParseResult = InteractionHandler.ParseResult<StringSelectMenuHandler>;

@ApplyOptions<InteractionHandler.Options>({
	interactionHandlerType: InteractionHandlerTypes.SelectMenu
})
export class StringSelectMenuHandler extends InteractionHandler {
	public override async run(interaction: StringSelectMenuInteraction<'cached'>, result: InteractionHandler.ParseResult<this>) {
		this.container.client.emit(XIVEventBuddyEvents.UpdateEmbed, {
			interaction,
			eventId: result.eventId,
			guildId: interaction.guildId,
			origin: UpdateEmbedPayloadOrigin.RoleSelectMenu
		});

		const content = await resolveKey(interaction, 'interactionHandlers:phantomJobSelectMenu', {
			phantomJobEmoji: XIVEventBuddyEmojis[result.selectedPhantomJob],
			phantomJobName: inlineCode(await resolveKey(interaction, getSignupLabelKey(result.selectedPhantomJob)))
		});
		return interaction.editReply({
			content: [content, result.warning].filter(Boolean).join('\n'),
			components: result.commentsEnabled ? await commentButtons(interaction, result.instanceId) : []
		});
	}

	public override async parse(interaction: StringSelectMenuInteraction<'cached'>) {
		if (!interaction.customId.startsWith(CustomIdPrefixes.PhantomJobSelectMenu)) return this.none();

		await interaction.deferReply({ flags: MessageFlags.Ephemeral });

		const [, eventId] = interaction.customId.split('|');

		const instance = await findSignupInstance(eventId, interaction.guildId, { messageId: interaction.message.id });

		if (!instance) {
			throw new UserError({
				message: await resolveKey(interaction, 'interactionHandlers:selectMenuUnexpectedError'),
				identifier: ErrorIdentifiers.UnableToFindEventForSelectMenuChoiceError
			});
		}

		const selectedPhantomJob = interaction.values[0] as $Enums.Jobs;
		await saveSignup(instance.id, interaction.user.id, $Enums.Roles.PhantomJob, selectedPhantomJob);
		const warning = await shareSignup(interaction, instance.commentThreadId);
		return this.some({ selectedPhantomJob, eventId, instanceId: instance.id, commentsEnabled: instance.commentThreadId !== null, warning });
	}
}
