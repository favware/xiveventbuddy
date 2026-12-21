import { roleMention, type MessageMentionOptions } from 'discord.js';

export function getEventMentions(rolesToPing: readonly string[], guildId: string) {
	const roles: string[] = [];
	const mentions = rolesToPing.map((role) => {
		if (role === guildId || role === 'everyone' || role === '@everyone') return '@everyone';
		if (role === 'here' || role === '@here') return '@here';

		roles.push(role);
		return roleMention(role);
	});

	const allowedMentions: MessageMentionOptions = {
		parse: roles.length < mentions.length ? ['everyone'] : [],
		roles
	};

	return { mentions, allowedMentions };
}
