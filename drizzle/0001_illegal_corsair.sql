CREATE TABLE `resumes` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`document_json` text NOT NULL,
	`ats_score` integer,
	`template_id` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
