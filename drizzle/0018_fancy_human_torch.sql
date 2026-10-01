CREATE TABLE `subscription_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`email` text NOT NULL,
	`plan` text NOT NULL,
	`amount` integer NOT NULL,
	`currency` text DEFAULT 'TRY' NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`review_note` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`reviewed_at` text,
	`reviewed_by` text
);
--> statement-breakpoint
CREATE INDEX `idx_subscription_request_status` ON `subscription_requests` (`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_subscription_request_user` ON `subscription_requests` (`user_id`,`created_at`);