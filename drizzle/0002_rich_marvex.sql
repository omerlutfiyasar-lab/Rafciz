CREATE TABLE `orders` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`product_name` text NOT NULL,
	`customer_name` text NOT NULL,
	`phone` text NOT NULL,
	`width` integer NOT NULL,
	`height` integer NOT NULL,
	`depth` integer NOT NULL,
	`color` text NOT NULL,
	`quantity` integer DEFAULT 1 NOT NULL,
	`estimated_price` integer NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'new' NOT NULL,
	`created_at` text NOT NULL
);
