import { $Enums } from '#lib/generated/prisma-client/client';
import { CustomIdPrefixes } from '#lib/util/constants';
import { prepareJobButtonReply } from '#lib/util/functions/handleJobOrRoleButtonClick';
import { ApplyOptions } from '@sapphire/decorators';
import { InteractionHandler, InteractionHandlerTypes } from '@sapphire/framework';
import type { ButtonInteraction } from 'discord.js';

@ApplyOptions<InteractionHandler.Options>({
	interactionHandlerType: InteractionHandlerTypes.Button
})
export class ButtonHandler extends InteractionHandler {
	public override async run(interaction: ButtonInteraction<'cached'>, reply: InteractionHandler.ParseResult<this>) {
		return interaction.editReply(reply);
	}

	public override async parse(interaction: ButtonInteraction<'cached'>) {
		if (!interaction.customId.startsWith(`${CustomIdPrefixes.Job}-${CustomIdPrefixes.Pictomancer}`)) return this.none();

		const reply = await prepareJobButtonReply(interaction, $Enums.Roles.MagicRangedDPS, $Enums.Jobs.Pictomancer);
		return this.some(reply);
	}
}
