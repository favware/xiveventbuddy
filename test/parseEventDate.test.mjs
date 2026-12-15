import { i18next } from '@sapphire/plugin-i18next';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseEventDate } from '../src/lib/util/functions/parseEventDate.ts';

await i18next.init({ lng: 'fr', resources: {} });

test('uses the shared i18next formatter for English short months when requested', (context) => {
	const formatter = context.mock.method(i18next, 'format');
	const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
	for (const [month, abbreviation] of months.entries()) {
		assert.equal(parseEventDate(`15-${abbreviation.toLowerCase()}-2027`, 'en-US'), Date.UTC(2027, month, 15));
		assert.equal(parseEventDate(`15/${abbreviation.toUpperCase()}/2027`, 'en-US'), Date.UTC(2027, month, 15));
	}
	assert.ok(formatter.mock.callCount() > 0);
});

test('accepts Dutch short months for both Dutch locale tags and still accepts English', () => {
	for (const locale of ['nl', 'nl-NL']) {
		assert.equal(parseEventDate('15-mrt-2027', locale), Date.UTC(2027, 2, 15));
		assert.equal(parseEventDate('15/MEI/2027', locale), Date.UTC(2027, 4, 15));
		assert.equal(parseEventDate('15-okt-2027', locale), Date.UTC(2027, 9, 15));
		assert.equal(parseEventDate('15-Oct-2027', locale), Date.UTC(2027, 9, 15));
	}
	assert.equal(parseEventDate('15-mrt-2027', 'en-US'), null);
});

test('accepts localized short months with accents and punctuation', () => {
	assert.equal(parseEventDate('15-FÉVR.-2027', 'fr'), Date.UTC(2027, 1, 15));
});

test('preserves numeric dates and validates leap days', () => {
	assert.equal(parseEventDate('29-02-2028', 'nl'), Date.UTC(2028, 1, 29));
	assert.equal(parseEventDate('29/02/2028', 'en-US'), Date.UTC(2028, 1, 29));
	assert.equal(parseEventDate('29/Feb/2028', 'en-US'), Date.UTC(2028, 1, 29));
	assert.equal(parseEventDate('29-Feb-2027', 'en-US'), null);
});

test('rejects unknown abbreviations, invalid days and malformed dates', () => {
	for (const input of ['15-Foo-2027', '15-Sept-2027', '31-Apr-2027', '15-Jan/2027', '15-Jan-2027-extra']) {
		assert.equal(parseEventDate(input, 'en-US'), null, input);
	}
});
