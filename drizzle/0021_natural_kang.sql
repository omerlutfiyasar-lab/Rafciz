ALTER TABLE `customer_projects` ADD `legal_accepted_at` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `orders` ADD `legal_accepted_at` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `pro_verifications` ADD `legal_accepted_at` text DEFAULT '' NOT NULL;