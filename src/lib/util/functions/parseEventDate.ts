import { i18next } from '@sapphire/plugin-i18next';

const englishLocale = 'en-US';
const monthAbbreviations = new Map<string, string[]>();

function getMonthAbbreviations(locale: string): string[] {
	const cached = monthAbbreviations.get(locale);
	if (cached) return cached;

	const abbreviations = Array.from({ length: 12 }, (_, month) =>
		i18next
			.format(new Date(Date.UTC(2_000, month, 1)), 'datetime', locale, { calendar: 'gregory', month: 'short', timeZone: 'UTC' })
			.toLocaleLowerCase(locale)
	);
	monthAbbreviations.set(locale, abbreviations);
	return abbreviations;
}

function getMonthNumber(month: string, locale: string): number {
	if (/^\d{1,2}$/.test(month)) return Number(month);

	const localizedMonth = getMonthAbbreviations(locale).indexOf(month.toLocaleLowerCase(locale));
	if (localizedMonth !== -1 || locale === englishLocale) return localizedMonth + 1;

	return getMonthAbbreviations(englishLocale).indexOf(month.toLocaleLowerCase(englishLocale)) + 1;
}

export function parseEventDate(input: string, locale: string): number | null {
	const { day, month, year } = /^(?<day>\d{1,2})(?<separator>[/-])(?<month>.+)\k<separator>(?<year>\d{4})$/.exec(input)?.groups ?? {};
	if (!day || !month || !year) return null;

	const monthNumber = getMonthNumber(month, locale);
	if (monthNumber < 1 || monthNumber > 12) return null;

	const timestamp = Date.parse(`${year}-${String(monthNumber).padStart(2, '0')}-${day.padStart(2, '0')}`);
	return new Date(timestamp).getUTCDate() === Number(day) ? timestamp : null;
}
