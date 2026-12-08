ALTER TYPE "public"."proctoring_event_type" ADD VALUE 'gaze_away' BEFORE 'page_close';--> statement-breakpoint
ALTER TABLE "exam_attempts" ADD COLUMN "gaze_strikes" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "exams" ADD COLUMN "require_gaze_check" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "exams" ADD COLUMN "look_away_grace_seconds" integer DEFAULT 10 NOT NULL;