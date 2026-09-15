CREATE TABLE `community_likes` (
	`id` text PRIMARY KEY NOT NULL,
	`post_id` text NOT NULL,
	`user_id` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_community_like_user` ON `community_likes` (`post_id`,`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `idx_review_job_once` ON `pro_reviews` (`job_id`);