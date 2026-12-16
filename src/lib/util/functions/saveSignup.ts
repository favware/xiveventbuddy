import type { Jobs, Roles } from '#lib/generated/prisma-client/client';
import { container } from '@sapphire/framework';

export async function saveSignup(eventInstanceId: string, discordId: string, role: Roles, job: Jobs | null, comment?: string) {
	const { _max } = await container.prisma.participant.aggregate({ where: { eventInstanceId }, _max: { signupOrder: true } });
	const data = { job, role, comment };
	return container.prisma.participant.upsert({
		where: { eventInstanceId_discordId: { eventInstanceId, discordId } },
		create: { ...data, eventInstanceId, discordId, signupOrder: (_max.signupOrder ?? 0) + 1 },
		update: data
	});
}

export function findSignupInstance(eventId: string, guildId: string, source: { id?: string; messageId?: string }) {
	return container.prisma.eventInstance.findUnique({
		where: { eventId, isDisabled: false, event: { guildId }, ...source },
		select: {
			id: true,
			eventId: true,
			commentThreadId: true,
			dateTime: true,
			messageId: true,
			event: { select: { name: true, channelId: true } }
		}
	});
}
