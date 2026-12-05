CREATE TABLE "scores" (
	"id" serial PRIMARY KEY,
	"name" text NOT NULL,
	"exam_title" text NOT NULL,
	"score" real NOT NULL,
	"quote" text DEFAULT '' NOT NULL,
	"delete_token" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "scores_score_idx" ON "scores" ("score");--> statement-breakpoint
CREATE INDEX "scores_created_at_idx" ON "scores" ("created_at");