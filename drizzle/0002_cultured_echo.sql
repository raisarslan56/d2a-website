CREATE TABLE `portfolio_assets` (
	`id` text PRIMARY KEY NOT NULL,
	`project_id` text NOT NULL,
	`filename` text NOT NULL,
	`content_type` text NOT NULL,
	`kind` text NOT NULL,
	`storage_key` text NOT NULL,
	`size` integer NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `portfolio_projects` ADD `primary_asset_id` text;--> statement-breakpoint
ALTER TABLE `portfolio_projects` ADD `cover_asset_id` text;