import { getEventMentions } from '../src/lib/util/functions/getEventMentions';

test.each([
	['123', '@everyone'],
	['everyone', '@everyone'],
	['@everyone', '@everyone'],
	['here', '@here'],
	['@here', '@here']
])('formats %s as %s without allowing it as a role ID', (value, expected) => {
	expect(getEventMentions(['456', value, '789'], '123')).toStrictEqual({
		mentions: ['<@&456>', expected, '<@&789>'],
		allowedMentions: { parse: ['everyone'], roles: ['456', '789'] }
	});
});

test('does not enable mass mentions for ordinary roles', () => {
	expect(getEventMentions(['456'], '123')).toStrictEqual({
		mentions: ['<@&456>'],
		allowedMentions: { parse: [], roles: ['456'] }
	});
});

test('allows no mentions for an empty list', () => {
	expect(getEventMentions([], '123')).toStrictEqual({ mentions: [], allowedMentions: { parse: [], roles: [] } });
});
