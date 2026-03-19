ALTER TABLE `application_events` ADD `event_type` text DEFAULT 'status_change' NOT NULL;--> statement-breakpoint
ALTER TABLE `application_events` ADD `label` text;