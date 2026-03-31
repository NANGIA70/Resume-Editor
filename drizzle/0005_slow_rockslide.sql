CREATE TABLE `cover_letters` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`resume_id` text NOT NULL,
	`jd_id` text,
	`format` text NOT NULL,
	`content` text NOT NULL,
	`latex_content` text,
	`name` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `resumes` ADD `parent_resume_id` text;--> statement-breakpoint
ALTER TABLE `resumes` ADD `source_jd_id` text;--> statement-breakpoint
ALTER TABLE `resumes` ADD `archived_at` text;