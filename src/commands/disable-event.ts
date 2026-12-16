import { XIVEventBuddyCommand } from '#lib/extensions/XIVEventBuddyComand';
import { BrandingColors, ErrorIdentifiers, UpdateEmbedPayloadOrigin, XIVEventBuddyEvents } from '#lib/util/constants';
import { XIVEventBuddyEmojis } from '#lib/util/emojis';
import { resolveOnErrorCodes } from '#lib/util/functions/resolveOnErrorCodes';
import { closeEventSignupThread } from '#lib/util/functions/signupThread';
import { RegisterMessageContextMenuCommand } from '@sapphire/decorators';
import { UserError, type ContextMenuCommand } from '@sapphire/framework';
import { applyNameLocalizedBuilder, resolveKey } from '@sapphire/plugin-i18next';
import { isNullish } from '@sapphire/utilities';
import { minutesToMilliseconds } from 'date-fns';
import {
	ApplicationCommandType,
	ApplicationIntegrationType,
	ContainerComponent,
	InteractionContextType,
	MessageFlags,
	RESTJSONErrorCodes,
	type APITextDisplayComponent
} from 'discord.js';

@RegisterMessageContextMenuCommand((builder) =>
	applyNameLocalizedBuilder(builder, 'commands/disable-event:rootName')
		.setType(ApplicationCommandType.Message)
		.setIntegrationTypes(ApplicationIntegrationType.GuildInstall)
		.setContexts(InteractionContextType.Guild)
)
export class SlashCommand extends XIVEventBuddyCommand {
	public override async contextMenuRun(interaction: ContextMenuCommand.Interaction<'cached'>) {
		if (interaction.isMessageContextMenuCommand()) {
			await interaction.deferReply({ flags: MessageFlags.Ephemeral });
			const event = await this.container.prisma.event.findFirst({
				include: {
					instance: true
				},
				where: {
					guildId: interaction.guildId,
					channelId: interaction.channelId,
					instance: {
						messageId: interaction.targetId
					}
				}
			});

			if (event?.instance) {
				this.container.client.emit(XIVEventBuddyEvents.UpdateEmbed, {
					interaction,
					eventId: event.id,
					guildId: event.guildId,
					shouldDisableEvent: true,
					origin: UpdateEmbedPayloadOrigin.DisableEventCommand
				});

				await this.container.prisma.eventInstance.update({
					where: {
						id: event.instance.id
					},
					data: {
						isDisabled: true,
						hasSentReminder: true
					}
				});

				const closed = await closeEventSignupThread(event.instance.commentThreadId);
				if (isNullish(event.interval)) {
					await this.container.tasks.create({ name: 'delete-event', payload: { eventId: event.id } }, minutesToMilliseconds(8));
				}

				if (!closed) return interaction.editReply(await resolveKey(interaction, 'commands/disable-event:threadClosurePending'));
			} else {
				const { targetMessage } = interaction;

				if (targetMessage.author?.id === this.container.client.user?.id) {
					const containerComponent = targetMessage.components.at(0);

					if (containerComponent instanceof ContainerComponent) {
						const containerComponentJson = containerComponent.toJSON();
						containerComponentJson.accent_color = BrandingColors.ExpiredEvent;
						const raidLeaderLineComponent = containerComponentJson.components.at(4) as APITextDisplayComponent;
						const dateTimeComponent = containerComponentJson.components.at(5) as APITextDisplayComponent;

						raidLeaderLineComponent.content = raidLeaderLineComponent.content
							.replace(XIVEventBuddyEmojis.Signups, XIVEventBuddyEmojis.SignupsExpired)
							.replace(XIVEventBuddyEmojis.Duration, XIVEventBuddyEmojis.DurationExpired);

						dateTimeComponent.content = dateTimeComponent.content
							.replace(XIVEventBuddyEmojis.Date, XIVEventBuddyEmojis.DateExpired)
							.replace(XIVEventBuddyEmojis.Time, XIVEventBuddyEmojis.TimeExpired)
							.replace(XIVEventBuddyEmojis.Countdown, XIVEventBuddyEmojis.CountdownExpired);

						containerComponentJson.components[4] = raidLeaderLineComponent;
						containerComponentJson.components[5] = dateTimeComponent;

						await resolveOnErrorCodes(
							targetMessage.edit({
								components: [containerComponentJson],
								files: []
							}),
							RESTJSONErrorCodes.UnknownMessage,
							RESTJSONErrorCodes.MissingPermissions
						);
					}
				}
			}

			return interaction.editReply(await resolveKey(interaction, 'commands/disable-event:success'));
		}

		throw new UserError({
			identifier: ErrorIdentifiers.DisableEventTriggeredOnUserContextMenu,
			message: await resolveKey(interaction, 'globals:messageOnUserContext')
		});
	}
}
