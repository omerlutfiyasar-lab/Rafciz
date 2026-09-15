CREATE TABLE `pro_verifications` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`email` text NOT NULL,
	`legal_name` text NOT NULL,
	`tax_number` text NOT NULL,
	`document_type` text NOT NULL,
	`document_key` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`review_note` text DEFAULT '' NOT NULL,
	`submitted_at` text NOT NULL,
	`reviewed_at` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_pro_verification_user` ON `pro_verifications` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_pro_verification_status` ON `pro_verifications` (`status`,`submitted_at`);--> statement-breakpoint
ALTER TABLE `memberships` ADD `verification_status` text DEFAULT 'not_submitted' NOT NULL;--> statement-breakpoint
ALTER TABLE `memberships` ADD `verified_at` text;