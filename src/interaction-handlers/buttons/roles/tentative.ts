import { prepareRoleButtonReply } from '#lib/util/functions/handleJobOrRoleButtonClick';
import { CustomIdPrefixes } from '#utils/constants';
import { $Enums } from '#lib/generated/prisma-client/client';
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
		if (!interaction.customId.startsWith(CustomIdPrefixes.RoleTentative)) return this.none();

		const reply = await prepareRoleButtonReply(interaction, $Enums.Roles.Tentative);
		return reply ? this.some(reply) : this.none();
	}
}
