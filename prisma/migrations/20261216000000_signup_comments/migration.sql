ALTER TABLE "events" ADD COLUMN "allow_comments" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "event_instances" ADD COLUMN "comment_thread_id" TEXT;
ALTER TABLE "participants" ADD COLUMN "comment" TEXT;
