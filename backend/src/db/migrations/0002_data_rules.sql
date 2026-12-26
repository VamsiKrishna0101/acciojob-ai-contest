ALTER TABLE "dishes" ADD CONSTRAINT "dish_price_positive" CHECK ("dishes"."price" > 0);--> statement-breakpoint
ALTER TABLE "dishes" ADD CONSTRAINT "dish_prep_minutes_positive" CHECK ("dishes"."prep_minutes" > 0);--> statement-breakpoint
ALTER TABLE "dishes" ADD CONSTRAINT "dish_spice_level_range" CHECK ("dishes"."spice_level" between 0 and 5);--> statement-breakpoint
ALTER TABLE "dishes" ADD CONSTRAINT "dish_rating_range" CHECK ("dishes"."rating" between 0 and 5);--> statement-breakpoint
ALTER TABLE "group_items" ADD CONSTRAINT "group_quantity_positive" CHECK ("group_items"."quantity" > 0);--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "order_total_positive" CHECK ("orders"."total" > 0);--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profile_budget_positive" CHECK ("profiles"."budget" > 0);--> statement-breakpoint
ALTER TABLE "restaurants" ADD CONSTRAINT "restaurant_rating_range" CHECK ("restaurants"."rating" between 0 and 5);--> statement-breakpoint
ALTER TABLE "restaurants" ADD CONSTRAINT "restaurant_price_band_range" CHECK ("restaurants"."price_band" between 1 and 4);