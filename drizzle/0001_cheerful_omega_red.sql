CREATE TABLE `portfolio_projects` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`title` text NOT NULL,
	`category` text NOT NULL,
	`summary` text NOT NULL,
	`description` text NOT NULL,
	`organization` text DEFAULT '' NOT NULL,
	`tools` text DEFAULT '' NOT NULL,
	`outcome` text DEFAULT '' NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`steps` text NOT NULL,
	`chart_type` text NOT NULL,
	`chart_title` text NOT NULL,
	`chart_data` text NOT NULL,
	`is_sample` integer DEFAULT true NOT NULL,
	`featured` integer DEFAULT false NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `portfolio_projects_slug_unique` ON `portfolio_projects` (`slug`);