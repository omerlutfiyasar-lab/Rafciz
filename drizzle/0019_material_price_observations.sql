CREATE TABLE `material_price_observations` (
  `id` text PRIMARY KEY NOT NULL,
  `material_key` text NOT NULL,
  `source_name` text NOT NULL,
  `source_url` text NOT NULL,
  `price_per_m2` real NOT NULL,
  `currency` text NOT NULL DEFAULT 'TRY',
  `includes_vat` integer NOT NULL DEFAULT 1,
  `observed_at` text NOT NULL,
  `created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_material_price_observations_material_observed` ON `material_price_observations` (`material_key`,`observed_at`);
