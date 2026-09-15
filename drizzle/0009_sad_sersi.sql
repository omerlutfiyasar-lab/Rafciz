CREATE TABLE `usage_rights` (
	`user_id` text PRIMARY KEY NOT NULL,
	`measurement_uses` integer DEFAULT 0 NOT NULL,
	`measurement_started_at` text,
	`updated_at` text NOT NULL
);
