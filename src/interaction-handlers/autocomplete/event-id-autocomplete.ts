import { ApplyOptions } from '@sapphire/decorators';
import { InteractionHandler, InteractionHandlerTypes } from '@sapphire/framework';
import { cutText, isNullish, isNullishOrEmpty } from '@sapphire/utilities';
import { jaroWinkler } from '@skyra/jaro-winkler';
import { fetchT } from '@sapphire/plugin-i18next';
import { subHours } from 'date-fns';
import type { ApplicationCommandOptionChoiceData, AutocompleteInteraction } from 'discord.js';

@ApplyOptions<InteractionHandler.Options>({
	interactionHandlerType: InteractionHandlerTypes.Autocomplete
})
export class AutocompleteHandler extends InteractionHandler {
	public override async run(interaction: AutocompleteInteraction<'cached'>, result: InteractionHandler.ParseResult<this>) {
		return interaction.respond(result);
	}

	public override async parse(interaction: AutocompleteInteraction<'cached'>) {
		if (interaction.commandName !== 'event') return this.none();

		const focusedOption = interaction.options.getFocused(true);
		const subcommand = interaction.options.getSubcommand(true);

		if (focusedOption.name === 'id') {
			let allEvents = await this.container.prisma.event.findMany({
				where: {
					guildId: interaction.guildId
				},
				select: {
					id: true,
					duration: true,
					name: true,
					instance: {
						select: {
							id: true,
							dateTime: true
						}
					}
				}
			});

			if (isNullishOrEmpty(allEvents) || allEvents.every((event) => isNullish(event.instance))) {
				return this.some([]);
			}

			if (subcommand === 'remove-participant' || subcommand === 'edit') {
				const now = new Date();
				allEvents = allEvents.filter((event) => {
					if (!event.instance?.dateTime || typeof event.duration !== 'number') return false;
					const afterDurationOfEvent = subHours(now, event.duration);
					return event.instance.dateTime > afterDurationOfEvent;
				});
			}

			const translate = await fetchT(interaction);
			if (isNullishOrEmpty(focusedOption.value)) {
				const dateFormat = new Intl.DateTimeFormat(interaction.guildLocale, { dateStyle: 'full' });
				return this.some(
					allEvents.slice(0, 20).map((event) => {
						const formattedDate = event.instance?.dateTime
							? dateFormat.format(event.instance.dateTime)
							: translate('commands/event:unknownDate');
						return {
							name: cutText(
								translate('commands/event:autocompleteDateName', {
									date: formattedDate,
									name: event.name
								}),
								100
							),
							value: event.id
						};
					})
				);
			}

			return this.some(this.fuzzySearch(focusedOption.value, allEvents, translate));
		}

		return this.none();
	}

	private fuzzySearch(query: string, values: EventSelection[], translate: Awaited<ReturnType<typeof fetchT>>) {
		const results: EventSelectionWithSimilarity[] = [];
		const threshold = 0.3;
		const lowerCaseQuery = query.toLowerCase();

		let similarity: number;
		let almostExacts = 0;

		for (const value of values) {
			const lowerCaseName = value.name.toLowerCase();

			if (lowerCaseName === lowerCaseQuery) {
				similarity = 1;
			} else {
				similarity = jaroWinkler(lowerCaseQuery, value.name.toLowerCase());
			}

			if (similarity < threshold) continue;

			results.push({ ...value, similarity });
			if (similarity > 0.9) almostExacts++;
			if (almostExacts === 10) break;
		}

		if (!results.length) return [];

		return results
			.toSorted((a, b) => b.similarity - a.similarity)
			.slice(0, 20)
			.map<ApplicationCommandOptionChoiceData>((result) => ({
				name: cutText(translate('commands/event:autocompleteName', { name: result.name }), 100),
				value: result.id
			}));
	}
}

interface EventSelection {
	id: string;
	name: string;
}

interface EventSelectionWithSimilarity extends EventSelection {
	similarity: number;
}
