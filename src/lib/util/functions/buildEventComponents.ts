import { $Enums } from '#lib/generated/prisma-client/client';
import type { EventData } from '#lib/util/constants';
import { BrandingColors, CustomIdPrefixes } from '#lib/util/constants';
import { getEmojiForJob, XIVEventBuddyEmojis } from '#lib/util/emojis';
import { buildAddToCalendarUrl } from '#lib/util/functions/buildAddToCalendarUrl';
import { getPresenceStateButtons, getRemoveParticipationButton } from '#lib/util/functions/getPresenceStateButtons';
import {
	canAcceptMoreParticipants,
	getAbsentParticipants,
	getAllRounderParticipants,
	getBenchedParticipants,
	getHealerParticipants,
	getLateParticipants,
	getMagicRangedDpsParticipants,
	getMeleeDpsParticipants,
	getPhantomJobParticipants,
	getPhysRangedDpsParticipants,
	getPresentParticipants,
	getTankParticipants,
	getTentativeParticipants,
	type FilteredParticipant
} from '#lib/util/functions/participantRoleFilters';
import { getSignupLabelKey, roleOptions, phantomJobOptions } from '#lib/util/signupLabels';
import { fetchT, i18next } from '@sapphire/plugin-i18next';
import { isNullish, isNullishOrEmpty } from '@sapphire/utilities';
import {
	BaseInteraction,
	bold,
	ButtonBuilder,
	ButtonStyle,
	ContainerBuilder,
	inlineCode,
	roleMention,
	StringSelectMenuBuilder,
	StringSelectMenuOptionBuilder,
	time,
	TimestampStyles,
	underline,
	userMention,
	type Locale
} from 'discord.js';

interface BuildEventComponentsParams {
	addToCalendarString: string;
	durationString: string;
	event: EventData;
	interactionOrLocale: BaseInteraction | Locale;
	shouldDisableEvent?: boolean;
}

export async function buildEventComponents({
	interactionOrLocale,
	event,
	addToCalendarString,
	durationString,
	shouldDisableEvent = false
}: BuildEventComponentsParams) {
	const translate = interactionOrLocale instanceof BaseInteraction ? await fetchT(interactionOrLocale) : i18next.getFixedT(interactionOrLocale);

	const container = new ContainerBuilder();

	const benchedParticipants = getBenchedParticipants(event);
	const presentParticipants = getPresentParticipants(event);
	const absentParticipants = getAbsentParticipants(event);
	const lateParticipants = getLateParticipants(event);
	const tentativeParticipants = getTentativeParticipants(event);
	const meleeDpsParticipants = getMeleeDpsParticipants(event);
	const magicRangedDpsParticipants = getMagicRangedDpsParticipants(event);
	const physRangedDpsParticipants = getPhysRangedDpsParticipants(event);
	const tankParticipants = getTankParticipants(event);
	const healerParticipants = getHealerParticipants(event);
	const phantomJobParticipants = getPhantomJobParticipants(event);
	const allRounderParticipants = getAllRounderParticipants(event);

	if (!isNullishOrEmpty(event.rolesToPing)) {
		const content = translate('globals:andListValue', {
			value: event.rolesToPing.map(roleMention)
		});
		container.addTextDisplayComponents((textDisplay) => textDisplay.setContent(content));
	}

	container
		.setAccentColor(shouldDisableEvent ? BrandingColors.ExpiredEvent : BrandingColors.Primary)
		.addTextDisplayComponents((textDisplay) => textDisplay.setContent(event.name));

	if (event.description) {
		container.addTextDisplayComponents((textDisplay) => textDisplay.setContent(event.description!.split(/\\{2,4}n/).join('\n')));
	}

	container
		.addSeparatorComponents((separator) => separator)
		.addTextDisplayComponents(
			(textDisplay) =>
				textDisplay.setContent(
					[
						`${XIVEventBuddyEmojis.Leader} ${userMention(event.leader)}`,
						`${shouldDisableEvent ? XIVEventBuddyEmojis.SignupsExpired : XIVEventBuddyEmojis.Signups} ${bold(presentParticipants.length.toString())} (+${benchedParticipants.length + lateParticipants.length + tentativeParticipants.length})`,
						`${shouldDisableEvent ? XIVEventBuddyEmojis.DurationExpired : XIVEventBuddyEmojis.Duration} ${durationString}`
					].join('\t')
				),
			(textDisplay) =>
				textDisplay.setContent(
					[
						`${shouldDisableEvent ? XIVEventBuddyEmojis.DateExpired : XIVEventBuddyEmojis.Date} ${time(event.instance.dateTime, TimestampStyles.ShortDate)}`,
						`${shouldDisableEvent ? XIVEventBuddyEmojis.TimeExpired : XIVEventBuddyEmojis.Time} ${underline(time(event.instance.dateTime, TimestampStyles.ShortTime))}`,
						`${shouldDisableEvent ? XIVEventBuddyEmojis.CountdownExpired : XIVEventBuddyEmojis.Countdown} ${time(event.instance.dateTime, TimestampStyles.RelativeTime)}`
					].join('\t')
				)
		);

	if (event.maximumParticipants) {
		const content = translate('components:maximumParticipants', {
			maximumParticipants: event.maximumParticipants
		});
		container.addTextDisplayComponents((textDisplay) => textDisplay.setContent(`👥 ${content}`));
	}

	const addToCalendarUrl = await buildAddToCalendarUrl(event);
	if (addToCalendarUrl) {
		container.addActionRowComponents((actionRow) =>
			actionRow.setComponents(
				new ButtonBuilder().setURL(addToCalendarUrl).setLabel(addToCalendarString).setStyle(ButtonStyle.Link).setEmoji({ name: '📅' })
			)
		);
	}

	container.addSeparatorComponents((separator) => separator);

	if (event.variant === $Enums.EventVariant.NORMAL) {
		container
			.addTextDisplayComponents((textDisplay) =>
				textDisplay.setContent(
					[
						translate('components:tankSummary', {
							emoji: XIVEventBuddyEmojis.Tank,
							total: bold(tankParticipants.length.toString())
						}),
						translate('components:dpsSummary', {
							emoji: XIVEventBuddyEmojis.DPS,
							total: bold(
								(meleeDpsParticipants.length + physRangedDpsParticipants.length + magicRangedDpsParticipants.length).toString()
							)
						}),
						translate('components:healerSummary', {
							emoji: XIVEventBuddyEmojis.Healer,
							total: bold(healerParticipants.length.toString())
						})
					].join('\t')
				)
			)
			.addSeparatorComponents((separator) => separator);
	}

	if (tankParticipants.length > 0) {
		const tankLines = translate('globals:andListValue', {
			value: tankParticipants.map(filteredParticipantsNewLines)
		});
		const tankCount = bold(`(${tankParticipants.length.toString()})`);

		container.addTextDisplayComponents(
			(textDisplay) => textDisplay.setContent(`${XIVEventBuddyEmojis.Tank} ${bold(underline(translate('components:roleTank')))} ${tankCount}`),
			(textDisplay) => textDisplay.setContent(tankLines)
		);
	}

	if (meleeDpsParticipants.length > 0) {
		const meleeDpsLines = translate('globals:andListValue', {
			value: meleeDpsParticipants.map(filteredParticipantsNewLines)
		});
		const meleeDpsCount = bold(`(${meleeDpsParticipants.length.toString()})`);

		container.addTextDisplayComponents(
			(textDisplay) =>
				textDisplay.setContent(`${XIVEventBuddyEmojis.MeleeDPS} ${bold(underline(translate('components:rosterMelee')))} ${meleeDpsCount}`),
			(textDisplay) => textDisplay.setContent(meleeDpsLines)
		);
	}

	if (physRangedDpsParticipants.length > 0) {
		const physRangedDpsLines = translate('globals:andListValue', {
			value: physRangedDpsParticipants.map(filteredParticipantsNewLines)
		});
		const physRangedCount = bold(`(${physRangedDpsParticipants.length.toString()})`);

		container.addTextDisplayComponents(
			(textDisplay) =>
				textDisplay.setContent(
					`${XIVEventBuddyEmojis.PhysRangedDPS} ${bold(underline(translate('components:rosterRanged')))} ${physRangedCount}`
				),
			(textDisplay) => textDisplay.setContent(physRangedDpsLines)
		);
	}

	if (magicRangedDpsParticipants.length > 0) {
		const magicRangedDpsLines = translate('globals:andListValue', {
			value: magicRangedDpsParticipants.map(filteredParticipantsNewLines)
		});
		const magicDpsCount = bold(`(${magicRangedDpsParticipants.length.toString()})`);

		container.addTextDisplayComponents(
			(textDisplay) =>
				textDisplay.setContent(
					`${XIVEventBuddyEmojis.MagicRangedDPS} ${bold(underline(translate('components:rosterMagical')))} ${magicDpsCount}`
				),
			(textDisplay) => textDisplay.setContent(magicRangedDpsLines)
		);
	}

	if (healerParticipants.length > 0) {
		const healerLines = translate('globals:andListValue', {
			value: healerParticipants.map(filteredParticipantsNewLines)
		});
		const healerCount = bold(`(${healerParticipants.length.toString()})`);

		container.addTextDisplayComponents(
			(textDisplay) =>
				textDisplay.setContent(`${XIVEventBuddyEmojis.Healer} ${bold(underline(translate('components:roleHealer')))} ${healerCount}`),
			(textDisplay) => textDisplay.setContent(healerLines)
		);
	}

	if (allRounderParticipants.length > 0) {
		const allRounderLines = translate('globals:andListValue', {
			value: allRounderParticipants.map(filteredParticipantsNewLines)
		});
		const allRounderCount = bold(`(${allRounderParticipants.length.toString()})`);

		container.addTextDisplayComponents(
			(textDisplay) =>
				textDisplay.setContent(
					`${XIVEventBuddyEmojis.AllRounder} ${bold(underline(translate('components:roleAllRounder')))} ${allRounderCount}`
				),
			(textDisplay) => textDisplay.setContent(allRounderLines)
		);
	}

	if (phantomJobParticipants.length > 0) {
		const phantomJobLines = translate('globals:andListValue', {
			value: phantomJobParticipants.map(filteredParticipantsNewLines)
		});
		const phantomJobCount = bold(`(${phantomJobParticipants.length.toString()})`);

		container.addTextDisplayComponents(
			(textDisplay) =>
				textDisplay.setContent(
					`${XIVEventBuddyEmojis.PhantomJob} ${bold(underline(translate('components:rosterPhantomJobs')))} ${phantomJobCount}`
				),
			(textDisplay) => textDisplay.setContent(phantomJobLines)
		);
	}

	container.addSeparatorComponents((separator) => separator);

	let hasAddedStatusEntry = false;
	if (lateParticipants.length > 0) {
		const formattedLateParticipants = lateParticipants.map(formatParticipantsCommaSeparated).join(', ');

		container.addTextDisplayComponents((textDisplay) =>
			textDisplay.setContent(
				translate('components:lateRoster', {
					emoji: XIVEventBuddyEmojis.Late,
					total: lateParticipants.length,
					participants: formattedLateParticipants
				})
			)
		);
		hasAddedStatusEntry = true;
	}

	if (benchedParticipants.length > 0) {
		const formattedBenchedParticipants = benchedParticipants.map(formatParticipantsCommaSeparated).join(', ');

		container.addTextDisplayComponents((textDisplay) =>
			textDisplay.setContent(
				translate('components:benchedRoster', {
					emoji: XIVEventBuddyEmojis.Bench,
					total: benchedParticipants.length,
					participants: formattedBenchedParticipants
				})
			)
		);
		hasAddedStatusEntry = true;
	}

	if (tentativeParticipants.length > 0) {
		const formattedTentativeParticipants = tentativeParticipants.map(formatParticipantsCommaSeparated).join(', ');

		container.addTextDisplayComponents((textDisplay) =>
			textDisplay.setContent(
				translate('components:tentativeRoster', {
					emoji: XIVEventBuddyEmojis.Tentative,
					total: tentativeParticipants.length,
					participants: formattedTentativeParticipants
				})
			)
		);
		hasAddedStatusEntry = true;
	}

	if (absentParticipants.length > 0) {
		const formattedAbsentParticipants = absentParticipants.map(formatParticipantsCommaSeparated).join(', ');

		container.addTextDisplayComponents((textDisplay) =>
			textDisplay.setContent(
				translate('components:absentRoster', {
					emoji: XIVEventBuddyEmojis.Absence,
					total: absentParticipants.length,
					participants: formattedAbsentParticipants
				})
			)
		);
		hasAddedStatusEntry = true;
	}

	if (hasAddedStatusEntry) {
		container.addSeparatorComponents((separator) => separator);
	}

	const normalEvent = event.variant === $Enums.EventVariant.NORMAL;
	const options = normalEvent ? roleOptions : phantomJobOptions;
	const roleSelectMenu = new StringSelectMenuBuilder()
		.setCustomId(`${normalEvent ? CustomIdPrefixes.RoleSelectMenu : CustomIdPrefixes.PhantomJobSelectMenu}|${event.id}`)
		.setOptions(
			options.map(([value, description]) =>
				new StringSelectMenuOptionBuilder()
					.setValue(value)
					.setEmoji(XIVEventBuddyEmojis[value])
					.setLabel(translate(getSignupLabelKey(value)))
					.setDescription(translate(description))
			)
		);

	if (shouldDisableEvent) {
		roleSelectMenu.setDisabled(true).setPlaceholder(translate('components:eventClosed'));

		container.addActionRowComponents((actionRow) => actionRow.setComponents(roleSelectMenu));
	} else {
		if (!isNullish(event.maximumParticipants) && !canAcceptMoreParticipants(event.instance.participants, event.maximumParticipants)) {
			roleSelectMenu.setDisabled(true);
		}

		const presenceStateButtons = await getPresenceStateButtons(
			interactionOrLocale,
			event.maximumParticipants,
			event.instance.participants,
			event.id
		);
		container
			.addActionRowComponents((actionRow) => actionRow.setComponents(roleSelectMenu))
			.addActionRowComponents((actionRow) => actionRow.setComponents(presenceStateButtons));
	}

	if (event.bannerImage) {
		container.addMediaGalleryComponents((builder) =>
			builder.addItems((item) =>
				item //
					.setDescription(translate('components:eventBanner'))
					.setURL('attachment://banner.png')
			)
		);
	}

	if (!shouldDisableEvent) {
		const removeParticipationButton = await getRemoveParticipationButton(interactionOrLocale, event.id);
		container.addActionRowComponents((actionRow) => actionRow.setComponents(removeParticipationButton));
	}

	return container;
}

function filteredParticipantsNewLines(participant: FilteredParticipant): string {
	if (participant.job === null) {
		return formatParticipantsCommaSeparated(participant);
	}

	const emoji = getEmojiForJob(participant.job);
	return `${emoji} ${inlineCode(participant.signupOrder.toString())} ${bold(userMention(participant.discordId))}`;
}

function formatParticipantsCommaSeparated(participant: FilteredParticipant): string {
	return `${inlineCode(participant.signupOrder.toString())} ${bold(userMention(participant.discordId))}`;
}
