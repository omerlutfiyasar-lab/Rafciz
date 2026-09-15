CREATE TABLE `request_limits` (
	`scope` text NOT NULL,
	`actor_key` text NOT NULL,
	`window_start` integer NOT NULL,
	`request_count` integer DEFAULT 1 NOT NULL,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`scope`, `actor_key`)
);
