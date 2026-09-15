CREATE TABLE `customer_projects` (
	`id` text PRIMARY KEY NOT NULL,
	`customer_id` text NOT NULL,
	`customer_name` text NOT NULL,
	`title` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`city` text DEFAULT '' NOT NULL,
	`width` integer DEFAULT 0 NOT NULL,
	`height` integer DEFAULT 0 NOT NULL,
	`depth` integer DEFAULT 0 NOT NULL,
	`photo_key` text NOT NULL,
	`design_key` text,
	`visibility` text DEFAULT 'public' NOT NULL,
	`invited_pro_id` text,
	`status` text DEFAULT 'collecting' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_customer_projects_owner` ON `customer_projects` (`customer_id`);--> statement-breakpoint
CREATE INDEX `idx_customer_projects_visibility` ON `customer_projects` (`visibility`,`status`);--> statement-breakpoint
CREATE TABLE `project_quotes` (
	`id` text PRIMARY KEY NOT NULL,
	`project_id` text NOT NULL,
	`pro_id` text NOT NULL,
	`pro_name` text NOT NULL,
	`amount` integer NOT NULL,
	`visibility` text DEFAULT 'private' NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_project_quotes_project` ON `project_quotes` (`project_id`);--> statement-breakpoint
CREATE INDEX `idx_project_quotes_pro` ON `project_quotes` (`pro_id`);