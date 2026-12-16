import type { Jobs } from '#lib/generated/prisma-client/client';
import { getSignupLabelKey } from '#lib/util/signupLabels';
import { resolveKey } from '@sapphire/plugin-i18next';
import { inlineCode, type BaseInteraction } from 'discord.js';

export async function formatJobUpdateMessage(interaction: BaseInteraction, jobEmoji: string, jobName: Jobs): Promise<string> {
	return resolveKey(interaction, 'interactionHandlers:successfullyUpdatedJob', {
		jobEmoji,
		jobName: inlineCode(await resolveKey(interaction, getSignupLabelKey(jobName)))
	});
}
