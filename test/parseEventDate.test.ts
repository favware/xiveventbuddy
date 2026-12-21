import { i18next } from '@sapphire/plugin-i18next';
import { parseEventDate } from '../src/lib/util/functions/parseEventDate';

beforeAll(async () => {
	await i18next.init({ lng: 'fr', resources: {} });
});

test('uses the shared i18next formatter for English short months when requested', ({ onTestFinished }) => {
	const formatter = vi.spyOn(i18next, 'format');
	onTestFinished(() => formatter.mockRestore());
	const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
	for (const [month, abbreviation] of months.entries()) {
		expect(parseEventDate(`15-${abbreviation.toLowerCase()}-2027`, 'en-US')).toBe(Date.UTC(2_027, month, 15));
		expect(parseEventDate(`15/${abbreviation.toUpperCase()}/2027`, 'en-US')).toBe(Date.UTC(2_027, month, 15));
	}

	expect(formatter).toHaveBeenCalled();
});

test.each(['nl', 'nl-NL'])('accepts Dutch and English short months for %s', (locale) => {
	expect(parseEventDate('15-mrt-2027', locale)).toBe(Date.UTC(2_027, 2, 15));
	expect(parseEventDate('15/MEI/2027', locale)).toBe(Date.UTC(2_027, 4, 15));
	expect(parseEventDate('15-okt-2027', locale)).toBe(Date.UTC(2_027, 9, 15));
	expect(parseEventDate('15-Oct-2027', locale)).toBe(Date.UTC(2_027, 9, 15));
});

test('accepts localized short months with accents and punctuation', () => {
	expect(parseEventDate('15-FÉVR.-2027', 'fr')).toBe(Date.UTC(2_027, 1, 15));
});

test.each([
	['29-02-2028', 'nl'],
	['29/02/2028', 'en-US'],
	['29/Feb/2028', 'en-US']
])('accepts the leap day %s for %s', (input, locale) => {
	expect(parseEventDate(input, locale)).toBe(Date.UTC(2_028, 1, 29));
});

test.each(['15-mrt-2027', '29-Feb-2027', '15-Foo-2027', '15-Sept-2027', '31-Apr-2027', '15-Jan/2027', '15-Jan-2027-extra'])(
	'rejects %s for en-US',
	(input) => {
		expect(parseEventDate(input, 'en-US')).toBeNull();
	}
);
