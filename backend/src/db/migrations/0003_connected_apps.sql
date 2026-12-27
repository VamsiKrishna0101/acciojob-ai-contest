CREATE TYPE "public"."app" AS ENUM('claude-code', 'cursor', 'vscode', 'other');--> statement-breakpoint
ALTER TABLE "api_tokens" ADD COLUMN "app" "app";--> statement-breakpoint
ALTER TABLE "api_tokens" ADD COLUMN "last_used_at" timestamp with time zone;