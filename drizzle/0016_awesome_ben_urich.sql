ALTER TABLE `marketplace_jobs` ADD `country` text DEFAULT 'Türkiye' NOT NULL;--> statement-breakpoint
ALTER TABLE `marketplace_jobs` ADD `currency` text DEFAULT 'TRY' NOT NULL;--> statement-breakpoint
CREATE INDEX `idx_marketplace_jobs_location_category` ON `marketplace_jobs` (`country`,`city`,`category`);--> statement-breakpoint
ALTER TABLE `memberships` ADD `country` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `memberships` ADD `service_radius_km` integer DEFAULT 50 NOT NULL;--> statement-breakpoint
ALTER TABLE `memberships` ADD `languages` text DEFAULT '' NOT NULL;--> statement-breakpoint
CREATE INDEX `idx_memberships_location` ON `memberships` (`country`,`city`);