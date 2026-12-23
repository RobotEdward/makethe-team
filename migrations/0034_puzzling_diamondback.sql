CREATE TABLE `payment_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`game_id` text NOT NULL,
	`player_id` text NOT NULL,
	`kind` text NOT NULL,
	`reason` text,
	`amount_pence` integer NOT NULL,
	`fixture_id` text,
	`note` text,
	`created_by_player_id` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`reversed_at` integer,
	`reversed_by_player_id` text,
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`fixture_id`) REFERENCES `fixtures`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by_player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`reversed_by_player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `payment_entries_game_player_idx` ON `payment_entries` (`game_id`,`player_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `payment_entries_match_unique` ON `payment_entries` (`fixture_id`,`player_id`,`kind`) WHERE "payment_entries"."fixture_id" is not null and "payment_entries"."reversed_at" is null;--> statement-breakpoint
ALTER TABLE `fixtures` ADD `match_price_pence` integer;--> statement-breakpoint
ALTER TABLE `games` ADD `match_price_pence` integer;--> statement-breakpoint
ALTER TABLE `games` ADD `payments_from` integer;