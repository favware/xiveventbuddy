import { resolveKey } from '@sapphire/plugin-i18next';
import { inlineCode, type BaseInteraction } from 'discord.js';

export async function formatJobUpdateMessage(interaction: BaseInteraction, jobEmoji: string, jobName: string): Promise<string> {
	return resolveKey(interaction, 'interactionHandlers:successfullyUpdatedJob', { jobEmoji, jobName: inlineCode(jobName) });
}
