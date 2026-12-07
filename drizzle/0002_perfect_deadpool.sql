CREATE TABLE "exam_invites" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"exam_id" uuid NOT NULL,
	"email" text NOT NULL,
	"student_id" uuid,
	"sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "exam_invites" ADD CONSTRAINT "exam_invites_exam_id_exams_id_fk" FOREIGN KEY ("exam_id") REFERENCES "public"."exams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exam_invites" ADD CONSTRAINT "exam_invites_student_id_users_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "exam_invites_exam_email_idx" ON "exam_invites" USING btree ("exam_id","email");--> statement-breakpoint
CREATE INDEX "exam_invites_student_idx" ON "exam_invites" USING btree ("student_id");