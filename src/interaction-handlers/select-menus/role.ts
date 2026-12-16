import { getSignupLabelKey } from '#lib/util/signupLabels';
import { $Enums } from '#lib/generated/prisma-client/client';
import { CustomIdPrefixes, ErrorIdentifiers, UpdateEmbedPayloadOrigin, XIVEventBuddyEvents } from '#lib/util/constants';
import { XIVEventBuddyEmojis } from '#lib/util/emojis';
import { findSignupInstance, saveSignup } from '#lib/util/functions/saveSignup';
import { commentButtons } from '#lib/util/functions/signupComment';
import { shareSignup } from '#lib/util/functions/signupThread';
import { getHealerJobButtons } from '#lib/util/job-buttons/healer';
import { getMagicDpsJobButtons } from '#lib/util/job-buttons/magicdps';
import { getMeleeDpsJobButtons } from '#lib/util/job-buttons/meleedps';
import { getPhysRangedDpsJobButtons } from '#lib/util/job-buttons/physrangeddps';
import { getTankJobButtons } from '#lib/util/job-buttons/tank';
import { ApplyOptions } from '@sapphire/decorators';
import { InteractionHandler, InteractionHandlerTypes, UserError } from '@sapphire/framework';
import { resolveKey } from '@sapphire/plugin-i18next';
import { isNullishOrEmpty } from '@sapphire/utilities';
import { inlineCode, MessageFlags, type ActionRowBuilder, type ButtonBuilder, type StringSelectMenuInteraction } from 'discord.js';

export type RoleParseResult = InteractionHandler.ParseResult<StringSelectMenuHandler>;

@ApplyOptions<InteractionHandler.Options>({
	interactionHandlerType: InteractionHandlerTypes.SelectMenu
})
export class StringSelectMenuHandler extends InteractionHandler {
	public override async run(interaction: StringSelectMenuInteraction<'cached'>, result: InteractionHandler.ParseResult<this>) {
		let components: ActionRowBuilder<ButtonBuilder>[] | null;

		switch (result.selectedRole) {
			case $Enums.Roles.Tank:
				components = await getTankJobButtons(interaction, result);
				break;
			case $Enums.Roles.MeleeDPS:
				components = await getMeleeDpsJobButtons(interaction, result);
				break;
			case $Enums.Roles.PhysRangedDPS:
				components = await getPhysRangedDpsJobButtons(interaction, result);
				break;
			case $Enums.Roles.MagicRangedDPS:
				components = await getMagicDpsJobButtons(interaction, result);
				break;
			case $Enums.Roles.Healer:
				components = await getHealerJobButtons(interaction, result);
				break;
			case $Enums.Roles.AllRounder:
				components = null;
				break;
			case $Enums.Roles.Late:
			case $Enums.Roles.Tentative:
			case $Enums.Roles.Absence:
			case $Enums.Roles.Bench:
			case $Enums.Roles.PhantomJob:
				throw new UserError({
					message: await resolveKey(interaction, 'interactionHandlers:roleSelectUnexpectedError'),
					identifier: ErrorIdentifiers.UnexpectedRoleSelectMenuChoiceError
				});
		}

		if (isNullishOrEmpty(components)) {
			this.container.client.emit(XIVEventBuddyEvents.UpdateEmbed, {
				interaction,
				eventId: result.eventId,
				guildId: interaction.guildId,
				origin: UpdateEmbedPayloadOrigin.RoleSelectMenu
			});

			const content = await resolveKey(interaction, 'interactionHandlers:roleSelectSuccessful', {
				roleEmoji: XIVEventBuddyEmojis[result.selectedRole],
				roleName: inlineCode(await resolveKey(interaction, getSignupLabelKey(result.selectedRole)))
			});
			return interaction.editReply({
				content: [content, result.warning].filter(Boolean).join('\n'),
				components: result.commentsEnabled ? await commentButtons(interaction, result.instanceId) : []
			});
		}

		const content = await resolveKey(interaction, 'interactionHandlers:roleSelectSuccessfulWithJob', {
			roleEmoji: XIVEventBuddyEmojis[result.selectedRole],
			roleName: inlineCode(await resolveKey(interaction, getSignupLabelKey(result.selectedRole)))
		});
		return interaction.editReply({ content: [content, result.warning].filter(Boolean).join('\n'), components });
	}

	public override async parse(interaction: StringSelectMenuInteraction<'cached'>) {
		if (!interaction.customId.startsWith(CustomIdPrefixes.RoleSelectMenu)) return this.none();

		await interaction.deferReply({ flags: MessageFlags.Ephemeral });

		const [, eventId] = interaction.customId.split('|');

		const instance = await findSignupInstance(eventId, interaction.guildId, { messageId: interaction.message.id });

		if (!instance) {
			throw new UserError({
				message: await resolveKey(interaction, 'interactionHandlers:selectMenuUnexpectedError'),
				identifier: ErrorIdentifiers.UnableToFindEventForSelectMenuChoiceError
			});
		}

		const selectedRole = interaction.values[0] as $Enums.Roles;
		const job = selectedRole === $Enums.Roles.AllRounder ? $Enums.Jobs.AllRounder : null;
		await saveSignup(instance.id, interaction.user.id, selectedRole, job);
		const warning = await shareSignup(interaction, instance.commentThreadId);
		return this.some({ selectedRole, eventId, instanceId: instance.id, commentsEnabled: instance.commentThreadId !== null, warning });
	}
}
