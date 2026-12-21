import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getEventMentions } from '../src/lib/util/functions/getEventMentions.ts';

test('formats the guild role and special mentions without allowing them as role IDs', () => {
	for (const [value, expected] of [
		['123', '@everyone'],
		['everyone', '@everyone'],
		['@everyone', '@everyone'],
		['here', '@here'],
		['@here', '@here']
	]) {
		assert.deepEqual(getEventMentions(['456', value, '789'], '123'), {
			mentions: ['<@&456>', expected, '<@&789>'],
			allowedMentions: { parse: ['everyone'], roles: ['456', '789'] }
		});
	}
});

test('does not enable mass mentions for ordinary roles or an empty list', () => {
	assert.deepEqual(getEventMentions(['456'], '123'), {
		mentions: ['<@&456>'],
		allowedMentions: { parse: [], roles: ['456'] }
	});
	assert.deepEqual(getEventMentions([], '123'), { mentions: [], allowedMentions: { parse: [], roles: [] } });
});
