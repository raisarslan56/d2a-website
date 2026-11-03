CREATE TABLE `inquiries` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`company` text NOT NULL,
	`services` text NOT NULL,
	`description` text NOT NULL,
	`timeline` text NOT NULL,
	`budget` text NOT NULL,
	`created_at` text NOT NULL
);
