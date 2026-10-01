PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_marketplace_jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`customer_id` text NOT NULL,
	`customer_email` text NOT NULL,
	`category` text DEFAULT 'Diğer' NOT NULL,
	`title` text NOT NULL,
	`country` text DEFAULT 'Türkiye' NOT NULL,
	`city` text NOT NULL,
	`district` text DEFAULT '' NOT NULL,
	`preferred_date` text,
	`description` text NOT NULL,
	`budget` integer DEFAULT 0 NOT NULL,
	`currency` text DEFAULT 'TRY' NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`assigned_pro_id` text,
	`agreed_price` integer DEFAULT 0 NOT NULL,
	`commission_rate` integer DEFAULT 0 NOT NULL,
	`commission_amount` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_marketplace_jobs`("id", "customer_id", "customer_email", "category", "title", "country", "city", "district", "preferred_date", "description", "budget", "currency", "status", "assigned_pro_id", "agreed_price", "commission_rate", "commission_amount", "created_at") SELECT "id", "customer_id", "customer_email", "category", "title", "country", "city", "district", "preferred_date", "description", "budget", "currency", "status", "assigned_pro_id", "agreed_price", "commission_rate", "commission_amount", "created_at" FROM `marketplace_jobs`;--> statement-breakpoint
DROP TABLE `marketplace_jobs`;--> statement-breakpoint
ALTER TABLE `__new_marketplace_jobs` RENAME TO `marketplace_jobs`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `idx_marketplace_jobs_status_created` ON `marketplace_jobs` (`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_marketplace_jobs_location_category` ON `marketplace_jobs` (`country`,`city`,`category`);