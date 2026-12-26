import type { UIMessage } from "ai";

export type VegType = "veg" | "egg" | "nonveg";
export type Diet = "veg" | "jain" | "eggetarian" | "nonveg";

export const DIETS: { value: Diet; label: string }[] = [
  { value: "veg", label: "Vegetarian" },
  { value: "jain", label: "Jain" },
  { value: "eggetarian", label: "Eggetarian" },
  { value: "nonveg", label: "Non-veg" },
];
export const ALLERGENS = [
  { value: "peanut", label: "Peanuts" },
  { value: "tree_nut", label: "Tree nuts" },
  { value: "dairy", label: "Dairy" },
  { value: "gluten", label: "Gluten" },
  { value: "soy", label: "Soy" },
  { value: "egg", label: "Egg" },
  { value: "fish", label: "Fish" },
  { value: "shellfish", label: "Shellfish" },
];
export const CITIES = ["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Pune", "Chennai"];

/** "vegetarian", "Jain": the diet inside a sentence. */
export const dietWord = (diet: Diet) =>
  diet === "jain" ? "Jain" : DIETS.find((item) => item.value === diet)!.label.toLowerCase();

/** "peanuts and soy", or an empty text. */
export function allergenWords(allergens: string[]): string {
  const labels = ALLERGENS.filter((item) => allergens.includes(item.value)).map((item) => item.label.toLowerCase());
  return new Intl.ListFormat("en-IN").format(labels);
}

export interface Profile {
  name: string | null;
  diet: Diet;
  allergens: string[];
  budget: number | null;
  city: string;
  address: string;
}

export interface CartLine {
  dishId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Cart {
  restaurant: { id: string; name: string } | null;
  items: CartLine[];
  total: number;
  etaMinutes: number | null;
  avoidAllergens: string[];
  maxTotal: number | null;
  problems: { code: string; message: string }[];
  warnings: string[];
  needsSecondConfirmation: boolean;
}

/** Names the restaurant, or Genie may think of the order it placed just before. */
export const askForPreview = (cart: Cart) => `New order from ${cart.restaurant?.name}: show me the order preview`;

export type OrderStatus = "PLACED" | "ACCEPTED" | "PREPARING" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED";

export interface Order {
  id: string;
  status: OrderStatus;
  canCancel: boolean;
  restaurant: { id: string; name: string };
  items: CartLine[];
  total: number;
  etaMinutes: number;
  address: string;
  placedAt: string;
  history: { status: OrderStatus; at: string }[];
}

export interface Dish {
  id: string;
  name: string;
  price: number;
  vegType: VegType;
  spiceLevel: number;
  rating: number;
  allergens: string[];
  etaMinutes: number | null;
}

export interface Restaurant {
  id: string;
  name: string;
  cuisine: string;
  city: string;
  rating: number;
  isOpen: boolean;
  openHours: string;
  distanceKm: number;
}

export interface SearchHit extends Restaurant {
  etaMinutes: number;
  matchCount: number;
  dishes: Dish[];
}

export interface SearchResult {
  restaurants: SearchHit[];
  noMatch?: { reason: string; alternatives: SearchHit[] };
}

export interface Menu {
  restaurant: Restaurant & { deliversToYou: boolean };
  dishes: (Dish & { suitable: boolean; problems: string[] })[];
}

export interface Suggestions {
  greeting: string;
  chips: { label: string; prompt: string }[];
}

export type ChatMessage = UIMessage<{ language?: "english" | "hinglish" | "hindi" | "other" }>;

/** A tool call inside a message. Tool results use the MCP server's snake_case names. */
export interface ToolCall {
  id: string;
  name: string;
  running: boolean;
  input: Record<string, any>;
  output: any;
}

export function toolCallsOf(message: ChatMessage): ToolCall[] {
  return message.parts.flatMap((part) =>
    part.type === "dynamic-tool"
      ? [
          {
            id: part.toolCallId,
            name: part.toolName,
            running: part.state === "input-streaming" || part.state === "input-available",
            input: (part.input ?? {}) as Record<string, any>,
            output: part.state === "output-error" ? { error: { message: part.errorText } } : (part.output as any),
          },
        ]
      : [],
  );
}

export function textOf(message: ChatMessage): string {
  return message.parts.map((part) => (part.type === "text" ? part.text : "")).join("");
}

export type Preview = NonNullable<ReturnType<typeof pendingPreview>>;

/** The preview waiting for a yes, if this message ends with one. */
export function pendingPreview(message: ChatMessage | undefined) {
  if (message?.role !== "assistant") return null;
  for (const { name, output } of toolCallsOf(message).toReversed()) {
    if (name === "preview_order" && output?.confirmation_id) return { ...output, isSecond: false };
    if (output?.error?.code === "SECOND_CONFIRMATION_REQUIRED") return { ...output.error.details, isSecond: true };
  }
  return null;
}
