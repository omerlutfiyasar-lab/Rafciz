CREATE INDEX `idx_job_offers_job` ON `job_offers` (`job_id`);--> statement-breakpoint
CREATE INDEX `idx_marketplace_jobs_status_created` ON `marketplace_jobs` (`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_memberships_role_status` ON `memberships` (`role`,`status`);--> statement-breakpoint
CREATE INDEX `idx_pro_reviews_pro` ON `pro_reviews` (`pro_id`);