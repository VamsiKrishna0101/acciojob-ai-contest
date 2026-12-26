import { randomBytes } from "node:crypto";
import * as cartService from "../cart/cart.service.js";
import * as catalogService from "../catalog/catalog.service.js";
import { AppError } from "../middleware/errors.js";
import { getProfile } from "../profile/profile.service.js";
import * as groupRepository from "./group.repository.js";
import type { GroupLink, GroupView, GuestItem } from "./group.types.js";

const LINK_HOURS = 12;

/** Returns the host's open link, or creates one. */
export async function shareCart(hostId: string): Promise<GroupLink> {
  const existing = await groupRepository.findLinkByHost(hostId);
  if (existing) return { code: existing.code, expiresAt: existing.expiresAt };

  const link = {
    code: randomBytes(16).toString("base64url"),
    expiresAt: new Date(Date.now() + LINK_HOURS * 3_600_000),
  };
  await groupRepository.createLink({ hostId, ...link });
  return link;
}

export async function viewGroup(code: string): Promise<GroupView> {
  const link = await findLink(code);
  const [profile, cart, additions] = await Promise.all([
    getProfile(link.hostId),
    cartService.viewCart(link.hostId),
    groupRepository.findGuestItems(link.id),
  ]);
  const menu = cart.restaurant && (await catalogService.getMenu(link.hostId, cart.restaurant.id));

  return {
    hostName: profile.name ?? "Your friend",
    hostDiet: profile.diet,
    hostAllergens: [...new Set([...profile.allergens, ...cart.avoidAllergens])],
    restaurant: menu && {
      id: menu.restaurant.id,
      name: menu.restaurant.name,
      cuisine: menu.restaurant.cuisine,
    },
    dishes: (menu?.dishes ?? [])
      .filter((dish) => dish.suitable && !dish.allergens.some((a) => cart.avoidAllergens.includes(a)))
      .map(({ id, name, price, vegType, spiceLevel, rating, allergens }) => {
        return { id, name, price, vegType, spiceLevel, rating, allergens };
      }),
    cart: { items: cart.items, total: cart.total, maxTotal: cart.maxTotal },
    additions,
  };
}

/**
 * Adds a guest's dish to the host's cart through the normal cart service, so the
 * host's diet, allergens and limits apply to guests too. Guests can never order.
 */
export async function addGuestItem(code: string, item: GuestItem): Promise<GroupView> {
  const link = await findLink(code);
  const cart = await cartService.viewCart(link.hostId);
  if (!cart.restaurant) {
    throw new AppError(409, "NO_RESTAURANT_YET", "The host has not picked a restaurant yet.");
  }
  await cartService.changeItem(link.hostId, { dishId: item.dishId, quantity: item.quantity, mode: "add" });
  await groupRepository.addGuestItem(link.id, item);
  return viewGroup(code);
}

export async function findHostId(code: string): Promise<string> {
  return (await findLink(code)).hostId;
}

async function findLink(code: string) {
  const link = await groupRepository.findLinkByCode(code);
  if (!link) throw new AppError(404, "GROUP_NOT_FOUND", "This group link has expired or the order was placed.");
  return link;
}
