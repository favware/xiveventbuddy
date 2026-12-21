import { XIVEventBuddyCommand } from '#lib/extensions/XIVEventBuddyComand';
import { $Enums } from '#lib/generated/prisma-client/client';
import { ErrorIdentifiers, UpdateEmbedPayloadOrigin, XIVEventBuddyEvents, type EventData, type ListHeaders } from '#lib/util/constants';
import { XIVEventBuddyEmojis } from '#lib/util/emojis';
import { buildEventAttachment } from '#lib/util/functions/buildEventAttachment';
import { buildEventComponents } from '#lib/util/functions/buildEventComponents';
import { getEventMentions } from '#lib/util/functions/getEventMentions';
import { parseEventDate } from '#lib/util/functions/parseEventDate';
import { resolveOnErrorCodes } from '#lib/util/functions/resolveOnErrorCodes';
import { canCreateSignupThread, withSignupThread } from '#lib/util/functions/signupThread';
import { verifyHasSendPermissions } from '#lib/util/functions/verifyHasSendPermissions';
import { Owners } from '#root/config';
import { RegisterChatInputCommand } from '@sapphire/decorators';
import { fetch, FetchResultTypes } from '@sapphire/fetch';
import { Result, UserError, type ChatInputCommand } from '@sapphire/framework';
import { applyLocalizedBuilder, createLocalizedChoice, fetchLanguage, fetchT, resolveKey } from '@sapphire/plugin-i18next';
import { filterNullish, isNullishOrEmpty, isNullishOrZero } from '@sapphire/utilities';
import { addHours, format } from 'date-fns';
import {
	ApplicationIntegrationType,
	bold,
	heading,
	inlineCode,
	MessageFlags,
	RESTJSONErrorCodes,
	time,
	TimestampStyles,
	unorderedList,
	userMention
} from 'discord.js';

@RegisterChatInputCommand((command) =>
	applyLocalizedBuilder(command, 'commands/event:root') //
		.setIntegrationTypes(ApplicationIntegrationType.GuildInstall)
		.addSubcommand((builder) =>
			applyLocalizedBuilder(builder, 'commands/event:create')
				.addStringOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:event') //
						.setRequired(true)
				)
				.addStringOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:date') //
						.setRequired(true)
				)
				.addStringOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:time') //
						.setRequired(true)
				)
				.addNumberOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:duration') //
						.setChoices(
							createLocalizedChoice('commands/event:durationHalfHour', { value: 0.5 }),
							createLocalizedChoice('commands/event:duration1Hour', { value: 1 }),
							createLocalizedChoice('commands/event:duration1HourAndHalf', { value: 1.5 }),
							createLocalizedChoice('commands/event:duration2Hours', { value: 2 }),
							createLocalizedChoice('commands/event:duration3Hours', { value: 3 }),
							createLocalizedChoice('commands/event:duration4Hours', { value: 4 })
						)
						.setRequired(true)
				)
				.addStringOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:description') //
						.setRequired(false)
				)
				.addStringOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:interval') //
						.setRequired(false)
						.setChoices(
							createLocalizedChoice('commands/event:intervalWeekly', { value: $Enums.EventInterval.WEEKLY }),
							createLocalizedChoice('commands/event:intervalOnceEveryOtherWeek', {
								value: $Enums.EventInterval.ONCE_EVERY_OTHER_WEEK
							}),
							createLocalizedChoice('commands/event:intervalMonthly', { value: $Enums.EventInterval.MONTHLY }),
							createLocalizedChoice('commands/event:intervalOneBeforeLastFridayOfTheMonth', {
								value: $Enums.EventInterval.ONE_BEFORE_LAST_FRIDAY_OF_THE_MONTH
							})
						)
				)
				.addRoleOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:roleToPing') //
						.setRequired(false)
				)
				.addRoleOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:secondRoleToPing') //
						.setRequired(false)
				)
				.addRoleOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:thirdRoleToPing') //
						.setRequired(false)
				)
				.addChannelOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:channel') //
						.setRequired(false)
				)
				.addUserOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:leader') //
						.setRequired(false)
				)
				.addAttachmentOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:banner') //
						.setRequired(false)
				)
				.addStringOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:variant') //
						.setRequired(false)
						.setChoices(
							createLocalizedChoice('commands/event:variantNormal', { value: $Enums.EventVariant.NORMAL }),
							createLocalizedChoice('commands/event:variantOccultCrescent', { value: $Enums.EventVariant.OCCULT_CRESCENT })
						)
				)
				.addIntegerOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:reminder') //
						.setRequired(false)
						.setChoices(
							createLocalizedChoice('commands/event:reminder05Minutes', { value: 5 }),
							createLocalizedChoice('commands/event:reminder10Minutes', { value: 10 }),
							createLocalizedChoice('commands/event:reminder15Minutes', { value: 15 }),
							createLocalizedChoice('commands/event:reminder30Minutes', { value: 30 }),
							createLocalizedChoice('commands/event:reminder1Hour', { value: 60 }),
							createLocalizedChoice('commands/event:reminder2Hours', { value: 120 })
						)
				)
				.addChannelOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:reminderChannel') //
						.setRequired(false)
				)
				.addBooleanOption((builder) => applyLocalizedBuilder(builder, 'commands/event:allowComments'))
				.addIntegerOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:maximumParticipants') //
						.setRequired(false)
				)
		)
		.addSubcommand(
			(builder) => applyLocalizedBuilder(builder, 'commands/event:list') //
		)
		.addSubcommand((builder) =>
			applyLocalizedBuilder(builder, 'commands/event:edit') //
				.addStringOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:eventId') //
						.setAutocomplete(true)
						.setRequired(true)
				)
				.addStringOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:event') //
						.setRequired(false)
				)
				.addStringOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:date') //
						.setRequired(false)
				)
				.addStringOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:time') //
						.setRequired(false)
				)
				.addNumberOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:duration') //
						.setChoices(
							createLocalizedChoice('commands/event:durationHalfHour', { value: 0.5 }),
							createLocalizedChoice('commands/event:duration1Hour', { value: 1 }),
							createLocalizedChoice('commands/event:duration1HourAndHalf', { value: 1.5 }),
							createLocalizedChoice('commands/event:duration2Hours', { value: 2 }),
							createLocalizedChoice('commands/event:duration3Hours', { value: 3 }),
							createLocalizedChoice('commands/event:duration4Hours', { value: 4 })
						)
						.setRequired(false)
				)
				.addStringOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:description') //
						.setRequired(false)
				)
				.addStringOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:interval') //
						.setRequired(false)
						.setChoices(
							createLocalizedChoice('commands/event:intervalWeekly', { value: $Enums.EventInterval.WEEKLY }),
							createLocalizedChoice('commands/event:intervalOnceEveryOtherWeek', {
								value: $Enums.EventInterval.ONCE_EVERY_OTHER_WEEK
							}),
							createLocalizedChoice('commands/event:intervalMonthly', { value: $Enums.EventInterval.MONTHLY }),
							createLocalizedChoice('commands/event:intervalOneBeforeLastFridayOfTheMonth', {
								value: $Enums.EventInterval.ONE_BEFORE_LAST_FRIDAY_OF_THE_MONTH
							})
						)
				)
				.addRoleOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:roleToPing') //
						.setRequired(false)
				)
				.addRoleOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:secondRoleToPing') //
						.setRequired(false)
				)
				.addRoleOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:thirdRoleToPing') //
						.setRequired(false)
				)
				.addChannelOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:channel') //
						.setRequired(false)
				)
				.addUserOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:leader') //
						.setRequired(false)
				)
				.addAttachmentOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:banner') //
						.setRequired(false)
				)
				.addStringOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:variant') //
						.setRequired(false)
						.setChoices(
							createLocalizedChoice('commands/event:variantNormal', { value: $Enums.EventVariant.NORMAL }),
							createLocalizedChoice('commands/event:variantOccultCrescent', { value: $Enums.EventVariant.OCCULT_CRESCENT })
						)
				)
				.addIntegerOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:reminder') //
						.setRequired(false)
						.setChoices(
							createLocalizedChoice('commands/event:reminder05Minutes', { value: 5 }),
							createLocalizedChoice('commands/event:reminder10Minutes', { value: 10 }),
							createLocalizedChoice('commands/event:reminder15Minutes', { value: 15 }),
							createLocalizedChoice('commands/event:reminder30Minutes', { value: 30 }),
							createLocalizedChoice('commands/event:reminder1Hour', { value: 60 }),
							createLocalizedChoice('commands/event:reminder2Hours', { value: 120 })
						)
				)
				.addChannelOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:reminderChannel') //
						.setRequired(false)
				)
				.addIntegerOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:maximumParticipants') //
						.setRequired(false)
				)
		)
		.addSubcommand((builder) =>
			applyLocalizedBuilder(builder, 'commands/event:delete') //
				.addStringOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:eventId') //
						.setAutocomplete(true)
						.setRequired(true)
				)
		)
		.addSubcommand((builder) =>
			applyLocalizedBuilder(builder, 'commands/event:removeParticipant') //
				.addStringOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:eventId') //
						.setAutocomplete(true)
						.setRequired(true)
				)
				.addUserOption((builder) =>
					applyLocalizedBuilder(builder, 'commands/event:participant') //
						.setRequired(true)
				)
		)
)
export class SlashCommand extends XIVEventBuddyCommand {
	private readonly timeRegex = /^(?:0\d|1\d|2[0-4]):[0-5]\d$/;

	public override async chatInputRun(interaction: ChatInputCommand.Interaction<'cached'>) {
		await interaction.deferReply({ flags: MessageFlags.Ephemeral });

		const subcommand = interaction.options.getSubcommand(true) as 'create' | 'delete' | 'edit' | 'list' | 'remove-participant';

		switch (subcommand) {
			case 'create':
				return this.createEvent(interaction);
			case 'list':
				return this.listEvents(interaction);
			case 'edit':
				return this.editEvent(interaction);
			case 'delete':
				return this.deleteEvent(interaction);
			case 'remove-participant': {
				return this.removeParticipant(interaction);
			}
		}
	}

	private async removeParticipant(interaction: ChatInputCommand.Interaction<'cached'>) {
		const id = interaction.options.getString('id', true);
		const participant = interaction.options.getUser('participant', true);

		const event = await this.container.prisma.event.findFirst({
			where: {
				id
			},
			select: {
				id: true,
				name: true,
				instance: {
					select: {
						id: true,
						participants: true
					}
				}
			}
		});

		if (!event?.instance?.participants.length) {
			throw new UserError({
				message: await resolveKey(interaction, 'commands/event:checksNoParticipantsFound', { eventName: event?.name ?? '' }),
				identifier: ErrorIdentifiers.RemoveParticipantNoParticipantsFound
			});
		}

		const participantData = event.instance.participants.find((eventParticipant) => eventParticipant.discordId === participant.id);

		if (!participantData) {
			throw new UserError({
				message: await resolveKey(interaction, 'commands/event:checksNotAParticipant', {
					participantMention: userMention(participant.id),
					eventName: event.name
				}),
				identifier: ErrorIdentifiers.RemoveParticipantNotFound
			});
		}

		await this.container.prisma.participant.delete({
			where: {
				eventInstanceId_discordId: {
					discordId: participant.id,
					eventInstanceId: event.instance.id
				}
			}
		});

		this.container.client.emit(XIVEventBuddyEvents.UpdateEmbed, {
			interaction,
			eventId: event.id,
			guildId: interaction.guildId,
			origin: UpdateEmbedPayloadOrigin.RemoveParticipantCommand
		});

		return interaction.editReply({
			content: await resolveKey(interaction, 'commands/event:removeParticipantSuccessful', {
				participantMention: userMention(participant.id),
				eventName: event.name
			})
		});
	}

	private async createEvent(interaction: ChatInputCommand.Interaction<'cached'>) {
		const dateUnixTimestamp = parseEventDate(interaction.options.getString('date', true), await fetchLanguage(interaction));

		if (dateUnixTimestamp === null) {
			return interaction.editReply({
				content: await resolveKey(interaction, 'commands/event:paramsInvalidDateFormat')
			});
		}

		const stringTime = interaction.options.getString('time', true);

		if (!this.timeRegex.test(stringTime)) {
			return interaction.editReply({
				content: await resolveKey(interaction, 'commands/event:paramsInvalidTimeFormat')
			});
		}

		const eventDate = this.setTimeAndTimezone(dateUnixTimestamp, stringTime);

		const channel = interaction.options.getChannel('channel', false);

		const eventChannel = channel ?? interaction.channel;

		if (!eventChannel?.isSendable()) {
			return interaction.editReply({
				content: await resolveKey(interaction, 'commands/event:paramsInvalidChannel')
			});
		}

		if (verifyHasSendPermissions(interaction, eventChannel)) {
			return interaction.editReply({
				content: await resolveKey(interaction, 'commands/event:checksChannelPermissions', {
					type: await resolveKey(interaction, 'commands/event:eventChannelType'),
					viewChannel: await resolveKey(interaction, `permissions:ViewChannel`),
					sendMessages: await resolveKey(interaction, `permissions:SendMessages`),
					embedLinks: await resolveKey(interaction, `permissions:EmbedLinks`)
				})
			});
		}

		const reminderChannel = interaction.options.getChannel('reminder-channel', false) ?? eventChannel;

		if (!reminderChannel?.isSendable()) {
			return interaction.editReply({
				content: await resolveKey(interaction, 'commands/event:paramsInvalidChannel')
			});
		}

		if (verifyHasSendPermissions(interaction, reminderChannel)) {
			return interaction.editReply({
				content: await resolveKey(interaction, 'commands/event:checksChannelPermissions', {
					type: await resolveKey(interaction, 'commands/event:reminderChannelType'),
					viewChannel: await resolveKey(interaction, `permissions:ViewChannel`),
					sendMessages: await resolveKey(interaction, `permissions:SendMessages`),
					embedLinks: await resolveKey(interaction, `permissions:EmbedLinks`)
				})
			});
		}

		const name = interaction.options.getString('name', true);
		const description = interaction.options.getString('description', false);
		const interval = interaction.options.getString('interval', false);
		const roleToPing = interaction.options.getRole('role-to-ping', false);
		const secondRoleToPing = interaction.options.getRole('second-role-to-ping', false);
		const thirdRoleToPing = interaction.options.getRole('third-role-to-ping', false);
		const eventDuration = interaction.options.getNumber('duration', true);
		const leader = interaction.options.getUser('leader', false);
		const variant = interaction.options.getString('variant', false);
		const reminder = interaction.options.getInteger('reminder', false);
		const maximumParticipants = interaction.options.getInteger('maximum-participants', false);

		const allowComments = interaction.options.getBoolean('allow-comments') === true && canCreateSignupThread(eventChannel);
		if (allowComments && (!name.trim() || name.length > 100)) {
			return interaction.editReply({ content: await resolveKey(interaction, 'commands/event:commentThreadTitle') });
		}

		const settings = { allowComments, name, leader: leader?.id ?? interaction.user.id, channelId: eventChannel.id };
		const bannerImage = await this.getBannerImage(interaction);
		const event = await withSignupThread(settings, addHours(eventDate, eventDuration), (commentThreadId) =>
			this.container.prisma.event.create({
				data: {
					...settings,
					allowComments: commentThreadId !== null,
					description,
					duration: eventDuration,
					guildId: interaction.guildId,
					interval: interval as $Enums.EventInterval,
					rolesToPing: [roleToPing?.id, secondRoleToPing?.id, thirdRoleToPing?.id].filter(filterNullish),
					bannerImage,
					variant: (variant as $Enums.EventVariant | null) ?? $Enums.EventVariant.NORMAL,
					reminderChannelId: reminderChannel.id,
					maximumParticipants,
					instance: { create: { dateTime: eventDate, reminder, commentThreadId } }
				},
				select: { id: true, instance: true }
			})
		);

		if (!event.instance) {
			return interaction.editReply({
				content: await resolveKey(interaction, 'commands/event:createUnexpectedError'),
				allowedMentions: { users: Owners }
			});
		}

		this.container.client.emit(XIVEventBuddyEvents.PostEmbed, { interaction, eventId: event.id, guildId: interaction.guildId });
		this.container.client.emit(XIVEventBuddyEvents.CreateServerEvent, {
			interaction,
			eventId: event.id,
			guildId: interaction.guildId,
			isReschedule: false,
			discordEventId: null
		});

		return interaction.editReply({
			content: await resolveKey(interaction, 'commands/event:createSuccessful', {
				eventName: inlineCode(name),
				eventId: inlineCode(event.id)
			})
		});
	}

	private async listEvents(interaction: ChatInputCommand.Interaction<'cached'>) {
		const eventInstances = await this.container.prisma.eventInstance.findMany({
			where: {
				event: {
					guildId: interaction.guildId
				}
			},
			select: {
				id: true,
				dateTime: true,
				reminder: true,
				event: {
					select: {
						name: true,
						description: true,
						rolesToPing: true,
						variant: true,
						maximumParticipants: true
					}
				}
			},
			orderBy: {
				dateTime: 'desc'
			}
		});

		if (eventInstances.length === 0) {
			return interaction.editReply({
				content: await resolveKey(interaction, 'commands/event:checksNoEventsFound')
			});
		}

		const translate = await fetchT(interaction);
		const eventIdHeader = heading(translate('commands/event:listEventId'), 2);
		const eventListHeader = heading(translate('commands/event:listTitle'), 1);

		const variantMapping = {
			[$Enums.EventVariant.NORMAL]: `${XIVEventBuddyEmojis.XIVEventBuddy} ${translate('commands/event:variantNormal')}`,
			[$Enums.EventVariant.OCCULT_CRESCENT]: `${XIVEventBuddyEmojis.PhantomJob} ${translate('commands/event:variantOccultCrescent')}`
		};

		const listHeaders = await resolveKey<string, { returnObjects: true }, ListHeaders>(interaction, 'commands/event:listHeaders');

		const eventList = (
			await Promise.all(
				eventInstances.map(async (eventInstance) => {
					const { id, dateTime, event, reminder } = eventInstance;
					const { name, description, rolesToPing, variant, maximumParticipants } = event;
					const hasReminder = isNullishOrZero(reminder) === false;
					const reminderText = hasReminder
						? await resolveKey(interaction, 'commands/event:listReminder', { reminder: reminder?.toString() ?? '' })
						: undefined;
					const rolesToPingHeader = await resolveKey(interaction, 'commands/event:listHeaderRoleToPing', {
						count: rolesToPing?.length ?? 0
					});

					return [
						`${eventIdHeader}: ${id}`,
						unorderedList(
							[
								`${bold(listHeaders.name)}: ${name}`,
								`${bold(listHeaders.description)}: ${description}`,
								`${bold(listHeaders.date)}: ${time(dateTime, TimestampStyles.ShortDate)}`,
								`${bold(listHeaders.time)}: ${time(dateTime, TimestampStyles.ShortTime)}`,
								isNullishOrEmpty(rolesToPing)
									? undefined
									: `${bold(rolesToPingHeader)}: ${getEventMentions(rolesToPing, interaction.guildId).mentions}`,
								`${bold(listHeaders.variant)}: ${variantMapping[variant]}`,
								hasReminder ? `${bold(listHeaders.reminder)}: ${reminderText}` : undefined,
								maximumParticipants ? `${bold(listHeaders.maximumParticipants)}: ${maximumParticipants}` : undefined
							].filter(filterNullish)
						)
					].join('\n');
				})
			)
		).join('\n\n');

		const messageContent = [eventListHeader, eventList].join('\n');

		if (messageContent.length > 2_000) {
			const file = Buffer.from(messageContent, 'utf8');
			const filename = `event-list-${interaction.user.id}.txt`;

			return interaction.editReply({
				content: await resolveKey(interaction, 'commands/event:listContentTooLong'),
				files: [{ attachment: file, name: filename }]
			});
		}

		return interaction.editReply({
			content: messageContent
		});
	}

	private async editEvent(interaction: ChatInputCommand.Interaction<'cached'>) {
		const id = interaction.options.getString('id', true);

		const existingEvent = await this.container.prisma.event.findFirst({
			where: {
				id
			},
			select: {
				id: true,
				name: true,
				bannerImage: true,
				channelId: true,
				description: true,
				duration: true,
				interval: true,
				leader: true,
				rolesToPing: true,
				variant: true,
				reminderChannelId: true,
				maximumParticipants: true,
				instance: {
					select: {
						dateTime: true,
						messageId: true,
						discordEventId: true,
						reminder: true,
						hasSentReminder: true,
						isDisabled: true
					}
				}
			}
		});

		if (!existingEvent?.instance) {
			throw new UserError({
				message: await resolveKey(interaction, 'commands/event:checksNoEventFoundWithId', {
					eventId: inlineCode(id)
				}),
				identifier: ErrorIdentifiers.EventEditIdNotFound
			});
		}

		const stringDate = interaction.options.getString('date', false);
		const dateUnixTimestamp = stringDate ? parseEventDate(stringDate, await fetchLanguage(interaction)) : null;

		if (stringDate && dateUnixTimestamp === null) {
			return interaction.editReply({
				content: await resolveKey(interaction, 'commands/event:paramsInvalidDateFormat')
			});
		}

		const stringTime = interaction.options.getString('time', false);

		if (stringTime && !this.timeRegex.test(stringTime)) {
			return interaction.editReply({
				content: await resolveKey(interaction, 'commands/event:paramsInvalidTimeFormat')
			});
		}

		const eventDate = this.setTimeAndTimezone(
			dateUnixTimestamp ?? existingEvent.instance.dateTime.getTime(),
			stringTime ?? format(existingEvent.instance.dateTime, 'HH:mm')
		);

		const name = interaction.options.getString('name', false) ?? existingEvent.name;
		const description = interaction.options.getString('description', false) ?? existingEvent.description;
		const interval = interaction.options.getString('interval', false) ?? existingEvent.interval;
		const channel = interaction.options.getChannel('channel', false);
		const eventDuration = interaction.options.getNumber('duration', false);
		const roleToPing = interaction.options.getRole('role-to-ping', false);
		const secondRoleToPing = interaction.options.getRole('second-role-to-ping', false);
		const thirdRoleToPing = interaction.options.getRole('third-role-to-ping', false);
		const leader = interaction.options.getUser('leader', false);
		const variant = interaction.options.getString('variant', false);
		const reminder = interaction.options.getInteger('reminder', false) ?? existingEvent.instance.reminder;
		const reminderChannel = interaction.options.getChannel('reminder-channel', false);
		const maximumParticipants = interaction.options.getInteger('maximum-participants', false);

		const resolvedEventChannel =
			channel ?? (existingEvent.channelId ? interaction.guild.channels.cache.get(existingEvent.channelId) : null) ?? interaction.channel;

		const resolvedReminderChannel =
			reminderChannel ??
			(existingEvent.reminderChannelId ? interaction.guild.channels.cache.get(existingEvent.reminderChannelId) : null) ??
			resolvedEventChannel ??
			interaction.channel;

		let rolesToPing = [roleToPing?.id, secondRoleToPing?.id, thirdRoleToPing?.id].filter(filterNullish);

		if (isNullishOrEmpty(rolesToPing)) {
			rolesToPing = existingEvent.rolesToPing;
		}

		if (!resolvedEventChannel?.isSendable()) {
			return interaction.editReply({
				content: await resolveKey(interaction, 'commands/event:paramsInvalidChannel')
			});
		}

		if (!resolvedReminderChannel?.isSendable()) {
			return interaction.editReply({
				content: await resolveKey(interaction, 'commands/event:paramsInvalidChannel')
			});
		}

		const updatedEvent = await this.container.prisma.event.update({
			where: {
				id
			},
			data: {
				name,
				description,
				channelId: resolvedEventChannel.id,
				guildId: interaction.guildId,
				interval: interval as $Enums.EventInterval,
				rolesToPing,
				leader: leader?.id ?? existingEvent.leader,
				bannerImage: (await this.getBannerImage(interaction)) ?? existingEvent.bannerImage,
				duration: eventDuration ?? existingEvent.duration,
				variant: (variant as $Enums.EventVariant | null) ?? existingEvent.variant,
				reminderChannelId: resolvedReminderChannel.id,
				maximumParticipants: maximumParticipants ?? existingEvent.maximumParticipants,
				instance: {
					update: {
						dateTime: eventDate,
						reminder,
						hasSentReminder: existingEvent.instance.hasSentReminder,
						isDisabled: existingEvent.instance.isDisabled,
						discordEventId: existingEvent.instance.discordEventId
					}
				}
			},
			select: {
				id: true,
				name: true,
				bannerImage: true,
				channelId: true,
				createdAt: true,
				description: true,
				duration: true,
				interval: true,
				leader: true,
				rolesToPing: true,
				updatedAt: true,
				variant: true,
				maximumParticipants: true,
				instance: {
					include: {
						participants: true
					}
				}
			}
		});

		this.container.client.emit(XIVEventBuddyEvents.UpdateServerEvent, {
			interaction,
			eventId: updatedEvent.id,
			guildId: interaction.guildId
		});

		if (resolvedEventChannel.id === existingEvent.channelId) {
			this.container.client.emit(XIVEventBuddyEvents.UpdateEmbed, {
				interaction,
				eventId: updatedEvent.id,
				guildId: interaction.guildId,
				origin: UpdateEmbedPayloadOrigin.EditEventCommand
			});
		} else {
			const existingMessageChannel = await resolveOnErrorCodes(
				interaction.guild.channels.fetch(existingEvent.channelId),
				RESTJSONErrorCodes.UnknownChannel
			);

			if (existingMessageChannel?.isSendable() && existingEvent.instance.messageId) {
				const oldPostedMessage = await resolveOnErrorCodes(
					existingMessageChannel.messages.fetch(existingEvent.instance.messageId),
					RESTJSONErrorCodes.UnknownMessage
				);
				await oldPostedMessage?.delete();

				const { mentions, allowedMentions } = getEventMentions(updatedEvent.rolesToPing, interaction.guildId);
				const postedMessage = await resolvedEventChannel.send({
					flags: [MessageFlags.IsComponentsV2],
					components: [
						await buildEventComponents({
							mentions,
							interactionOrLocale: interaction,
							event: updatedEvent as EventData,
							addToCalendarString: await resolveKey(interaction, 'globals:addToCalendar'),
							durationString: await resolveKey(interaction, 'globals:duration', {
								count: updatedEvent.duration
							})
						})
					],
					files: buildEventAttachment(updatedEvent as EventData),
					allowedMentions
				});

				await this.container.prisma.event.update({
					where: { id: updatedEvent.id },
					data: { instance: { update: { messageId: postedMessage.id } } }
				});
			}
		}

		return interaction.editReply({
			content: await resolveKey(interaction, 'commands/event:editEventSuccessful', {
				eventName: inlineCode(name)
			})
		});
	}

	private async deleteEvent(interaction: ChatInputCommand.Interaction<'cached'>) {
		const id = interaction.options.getString('id', true);

		const existingEvent = await this.container.prisma.event.findFirst({
			where: {
				id
			},
			select: {
				name: true,
				channelId: true,
				instance: {
					select: {
						messageId: true,
						discordEventId: true
					}
				}
			}
		});

		if (!existingEvent?.instance) {
			throw new UserError({
				message: await resolveKey(interaction, 'commands/event:checksNoEventFoundWithId', {
					eventId: inlineCode(id)
				}),
				identifier: ErrorIdentifiers.EventEditIdNotFound
			});
		}

		const resolvedEventChannel = interaction.guild.channels.cache.get(existingEvent.channelId);
		if (resolvedEventChannel?.isSendable() && existingEvent.instance.messageId) {
			try {
				const postedMessage = await resolveOnErrorCodes(
					resolvedEventChannel.messages.fetch(existingEvent.instance.messageId),
					RESTJSONErrorCodes.UnknownMessage
				);
				await postedMessage?.delete();
			} catch {
				// do nothing
			}
		}

		try {
			await this.container.prisma.event.delete({
				where: {
					id
				}
			});

			if (existingEvent.instance.discordEventId) {
				await resolveOnErrorCodes(
					interaction.guild.scheduledEvents.delete(existingEvent.instance.discordEventId),
					RESTJSONErrorCodes.UnknownGuildScheduledEvent
				);
			}

			return await interaction.editReply({
				content: await resolveKey(interaction, 'commands/event:deleteEventSuccessful', {
					eventName: inlineCode(existingEvent.name)
				})
			});
		} catch {
			return interaction.editReply({
				content: await resolveKey(interaction, 'commands/event:deleteUnexpectedError')
			});
		}
	}

	private async getBannerImage(interaction: ChatInputCommand.Interaction<'cached'>): Promise<string | null> {
		const file = interaction.options.getAttachment('banner-image', false);

		if (!file || isNullishOrZero(file.width) || isNullishOrZero(file.height)) return null;

		const { width, height } = file;

		if (width <= 128 && height <= 128) return file.url;

		const url = new URL(file.url);
		if (width === height) {
			url.searchParams.append('width', '128');
			url.searchParams.append('height', '128');
		} else if (width > height) {
			url.searchParams.append('width', '128');
			url.searchParams.append('height', Math.ceil((height * 128) / width).toString());
		} else {
			url.searchParams.append('width', Math.ceil((width * 128) / height).toString());
			url.searchParams.append('height', '128');
		}

		const downloadedImage = await Result.fromAsync(fetch(url, FetchResultTypes.Buffer));

		return downloadedImage.match({
			ok: (value) => value.toString('base64'),
			err: () => null
		});
	}

	private setTimeAndTimezone(dateUnixTimestamp: number, stringTime: string): Date {
		const [hours, minutes] = stringTime.split(':').map(Number);
		const eventDate = new Date(dateUnixTimestamp);
		const isDstObserved = eventDate.getTimezoneOffset() < this.stdTimezoneOffset(eventDate);
		eventDate.setUTCHours(isDstObserved ? hours - 1 : hours, minutes, 0, 0);

		const ukTimezoneOffset = new Date().getTimezoneOffset() - eventDate.getTimezoneOffset();

		eventDate.setMinutes(eventDate.getMinutes() + ukTimezoneOffset);

		return eventDate;
	}

	private stdTimezoneOffset(today: Date) {
		const jan = new Date(today.getFullYear(), 0, 1);
		const jul = new Date(today.getFullYear(), 6, 1);
		return Math.max(jan.getTimezoneOffset(), jul.getTimezoneOffset());
	}
}
