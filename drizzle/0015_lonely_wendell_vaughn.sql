CREATE TABLE `audit_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`actor_id` text NOT NULL,
	`entity_type` text NOT NULL,
	`entity_id` text NOT NULL,
	`action` text NOT NULL,
	`details` text DEFAULT '{}' NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_audit_entity_created` ON `audit_logs` (`entity_type`,`entity_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `disputes` (
	`id` text PRIMARY KEY NOT NULL,
	`job_id` text NOT NULL,
	`opened_by` text NOT NULL,
	`reason` text NOT NULL,
	`description` text NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`resolution` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_disputes_job_status` ON `disputes` (`job_id`,`status`);--> statement-breakpoint
CREATE TABLE `job_contracts` (
	`id` text PRIMARY KEY NOT NULL,
	`job_id` text NOT NULL,
	`customer_id` text NOT NULL,
	`pro_id` text NOT NULL,
	`terms_snapshot` text NOT NULL,
	`terms_hash` text NOT NULL,
	`status` text DEFAULT 'awaiting_signatures' NOT NULL,
	`customer_accepted_at` text,
	`pro_accepted_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_job_contract_job` ON `job_contracts` (`job_id`);--> statement-breakpoint
CREATE INDEX `idx_job_contract_parties` ON `job_contracts` (`customer_id`,`pro_id`);--> statement-breakpoint
CREATE TABLE `job_milestones` (
	`id` text PRIMARY KEY NOT NULL,
	`job_id` text NOT NULL,
	`position` integer NOT NULL,
	`title` text NOT NULL,
	`amount` integer NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_job_milestone_position` ON `job_milestones` (`job_id`,`position`);