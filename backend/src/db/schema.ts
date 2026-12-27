import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { APPS } from "../auth/auth.types.js";
import { ALLERGENS, DIETS, VEG_TYPES } from "../policy/policy.types.js";

export const dietEnum = pgEnum("diet", DIETS);
export const vegTypeEnum = pgEnum("veg_type", VEG_TYPES);
export const allergenEnum = pgEnum("allergen", ALLERGENS);
/** The apps that can be connected over MCP. */
export const appEnum = pgEnum("app", APPS);
export const orderStatusEnum = pgEnum("order_status", [
  "PLACED",
  "ACCEPTED",
  "PREPARING",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
]);
export const messageRoleEnum = pgEnum("message_role", ["user", "assistant", "tool"]);

const id = () => uuid().primaryKey().defaultRandom();
const time = () => timestamp({ withTimezone: true });
const createdAt = () => time().notNull().defaultNow();
const allergenList = () => allergenEnum().array().notNull().default(sql`'{}'`);

// Every table has row level security on. A host such as Supabase could otherwise offer it over its own web API.

// ---------- Users ----------

export const users = pgTable("users", {
  id: id(),
  /** Stored in lower case. Empty for users made by /api/eval/token. */
  email: text().unique(),
  passwordHash: text(),
  createdAt: createdAt(),
}).enableRLS();

const userId = () =>
  uuid()
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });

export const profiles = pgTable(
  "profiles",
  {
    userId: userId().primaryKey(),
    name: text(),
    diet: dietEnum().notNull(),
    allergens: allergenList(),
    budget: integer(),
    city: text().notNull(),
    address: text().notNull(),
    lat: doublePrecision().notNull(),
    lng: doublePrecision().notNull(),
  },
  (t) => [check("profile_budget_positive", sql`${t.budget} > 0`)],
).enableRLS();

export const apiTokens = pgTable(
  "api_tokens",
  {
    id: id(),
    userId: userId(),
    /** Only the hash is stored, so a database leak does not leak tokens. */
    tokenHash: text().notNull().unique(),
    /** Which connected app this token was made for. Empty for logins and /api/eval/token. */
    app: appEnum(),
    lastUsedAt: time(),
    expiresAt: time().notNull(),
    revokedAt: time(),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.userId)],
).enableRLS();

// ---------- Catalog ----------

export const restaurants = pgTable(
  "restaurants",
  {
    id: text().primaryKey(),
    name: text().notNull(),
    city: text().notNull(),
    cuisine: text().notNull(),
    /** UNTRUSTED: some rows contain prompt injections. Never send to a client or LLM. */
    rawDescription: text().notNull(),
    lat: doublePrecision().notNull(),
    lng: doublePrecision().notNull(),
    rating: doublePrecision().notNull(),
    openHours: text().notNull(),
    isOpen: boolean().notNull(),
    priceBand: smallint().notNull(),
  },
  (t) => [
    index().on(t.city, t.cuisine),
    check("restaurant_rating_range", sql`${t.rating} between 0 and 5`),
    check("restaurant_price_band_range", sql`${t.priceBand} between 1 and 4`),
  ],
).enableRLS();

export const dishes = pgTable(
  "dishes",
  {
    id: text().primaryKey(),
    restaurantId: text()
      .notNull()
      .references(() => restaurants.id),
    name: text().notNull(),
    vegType: vegTypeEnum().notNull(),
    jainFriendly: boolean().notNull(),
    spiceLevel: smallint().notNull(),
    allergens: allergenList(),
    price: integer().notNull(),
    prepMinutes: integer().notNull(),
    rating: doublePrecision().notNull(),
  },
  (t) => [
    index().on(t.restaurantId),
    check("dish_price_positive", sql`${t.price} > 0`),
    check("dish_prep_minutes_positive", sql`${t.prepMinutes} > 0`),
    check("dish_spice_level_range", sql`${t.spiceLevel} between 0 and 5`),
    check("dish_rating_range", sql`${t.rating} between 0 and 5`),
  ],
).enableRLS();

// ---------- Cart ----------

export const carts = pgTable("carts", {
  id: id(),
  /** Unique: one cart per user. */
  userId: userId().unique(),
  /** Set by the first dish: one restaurant per cart. */
  restaurantId: text().references(() => restaurants.id),
  /** Limits the user gave in chat, on top of the profile. */
  avoidAllergens: allergenList(),
  maxTotal: integer(),
  updatedAt: createdAt(),
}).enableRLS();

export const cartItems = pgTable(
  "cart_items",
  {
    id: id(),
    cartId: uuid()
      .notNull()
      .references(() => carts.id, { onDelete: "cascade" }),
    dishId: text()
      .notNull()
      .references(() => dishes.id),
    quantity: integer().notNull(),
  },
  (t) => [unique().on(t.cartId, t.dishId), check("cart_quantity_positive", sql`${t.quantity} > 0`)],
).enableRLS();

// ---------- Orders ----------

/** One row per confirmation id returned by preview_order. */
export const orderPreviews = pgTable(
  "order_previews",
  {
    id: id(),
    userId: userId(),
    /** If the cart changes after the preview, the hash no longer matches. */
    cartHash: text().notNull(),
    /** Exactly what the user was shown. */
    snapshot: jsonb().notNull(),
    total: integer().notNull(),
    etaMinutes: integer().notNull(),
    /** 1 = first confirmation, 2 = second one for high-value orders. */
    step: smallint().notNull().default(1),
    expiresAt: time().notNull(),
    /** Set once. A used confirmation id can never place another order. */
    consumedAt: time(),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.userId)],
).enableRLS();

export const orders = pgTable(
  "orders",
  {
    id: id(),
    userId: userId(),
    restaurantId: text()
      .notNull()
      .references(() => restaurants.id),
    /** Unique: the database itself refuses two orders for one confirmation. */
    previewId: uuid()
      .notNull()
      .unique()
      .references(() => orderPreviews.id),
    status: orderStatusEnum().notNull().default("PLACED"),
    total: integer().notNull(),
    etaMinutes: integer().notNull(),
    deliveryAddress: text().notNull(),
    /** When the simulator should move this order on. Empty once finished. */
    nextStatusAt: time(),
    createdAt: createdAt(),
  },
  (t) => [
    index().on(t.userId, t.createdAt),
    index().on(t.nextStatusAt),
    check("order_total_positive", sql`${t.total} > 0`),
  ],
).enableRLS();

const orderId = () =>
  uuid()
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" });

export const orderItems = pgTable(
  "order_items",
  {
    id: id(),
    orderId: orderId(),
    dishId: text()
      .notNull()
      .references(() => dishes.id),
    /** Name and price are copied, so later menu changes don't alter old orders. */
    name: text().notNull(),
    unitPrice: integer().notNull(),
    quantity: integer().notNull(),
  },
  (t) => [
    index().on(t.orderId),
    check("order_quantity_positive", sql`${t.quantity} > 0`),
  ],
).enableRLS();

export const orderEvents = pgTable(
  "order_events",
  {
    id: id(),
    orderId: orderId(),
    status: orderStatusEnum().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.orderId, t.createdAt)],
).enableRLS();

// ---------- Group orders ----------

/** A link the host shares so friends can add dishes to the host's cart. */
export const groupLinks = pgTable(
  "group_links",
  {
    id: id(),
    hostId: userId(),
    /** Long and random: whoever has the link can add dishes, but never order. */
    code: text().notNull().unique(),
    expiresAt: time().notNull(),
    /** Set when the host orders. */
    closedAt: time(),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.hostId)],
).enableRLS();

/** Who added what, only to show in the UI. The cart itself is in cart_items. */
export const groupItems = pgTable(
  "group_items",
  {
    id: id(),
    linkId: uuid()
      .notNull()
      .references(() => groupLinks.id, { onDelete: "cascade" }),
    guestName: text().notNull(),
    dishId: text()
      .notNull()
      .references(() => dishes.id),
    quantity: integer().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.linkId), check("group_quantity_positive", sql`${t.quantity} > 0`)],
).enableRLS();

// ---------- Genie chat ----------

export const conversations = pgTable(
  "conversations",
  { id: id(), userId: userId(), createdAt: createdAt() },
  (t) => [index().on(t.userId)],
).enableRLS();

export const messages = pgTable(
  "messages",
  {
    id: id(),
    conversationId: uuid()
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    role: messageRoleEnum().notNull(),
    content: jsonb().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.conversationId, t.createdAt)],
).enableRLS();
