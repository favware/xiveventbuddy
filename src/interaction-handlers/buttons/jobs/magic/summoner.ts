import { $Enums } from '#lib/generated/prisma-client/client';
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
		if (!interaction.customId.startsWith('job-summoner')) return this.none();

		const reply = await prepareJobButtonReply(interaction, $Enums.Roles.MagicRangedDPS, $Enums.Jobs.Summoner);
		return this.some(reply);
	}
}
