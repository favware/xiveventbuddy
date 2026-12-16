import { closeSignupThread } from '#lib/util/functions/signupThread';
import { ApplyOptions } from '@sapphire/decorators';
import { ScheduledTask } from '@sapphire/plugin-scheduled-tasks';

@ApplyOptions<ScheduledTask.Options>({ name: 'close-signup-thread' })
export class CloseSignupThreadTask extends ScheduledTask<'close-signup-thread'> {
	public override async run({ threadId }: { threadId: string }) {
		await closeSignupThread(threadId);
	}
}
