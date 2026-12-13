import "server-only";

import { cookies } from "next/headers";
import { z } from "zod";

import { getProductById } from "@/lib/products";
import type { Product } from "@/types/product";

const CART_COOKIE = "cart";
export const MAX_QUANTITY_PER_ITEM = 10;

const cartItemSchema = z.object({
  productId: z.string().regex(/^[a-f\d]{24}$/i),
  quantity: z.number().int().min(1).max(MAX_QUANTITY_PER_ITEM),
});

const cartSchema = z.array(cartItemSchema).max(50);

export type CartItem = z.infer<typeof cartItemSchema>;

export type CartLine = {
  product: Product;
  quantity: number;
  lineTotalCents: number;
};

export async function readCart(): Promise<CartItem[]> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(CART_COOKIE)?.value;
  if (!raw) return [];

  try {
    const parsed = cartSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

export async function writeCart(items: CartItem[]): Promise<void> {
  const cookieStore = await cookies();

  if (items.length === 0) {
    cookieStore.delete(CART_COOKIE);
    return;
  }

  cookieStore.set(CART_COOKIE, JSON.stringify(items), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
}

export async function clearCart(): Promise<void> {
  await writeCart([]);
}

// Joins cart cookie items with live product data from MongoDB.
// Inactive or deleted products are skipped.
export async function getCartLines(): Promise<CartLine[]> {
  const items = await readCart();

  const lines = await Promise.all(
    items.map(async (item) => {
      const product = await getProductById(item.productId);
      if (!product || !product.isActive) return null;

      return {
        product,
        quantity: item.quantity,
        lineTotalCents: product.priceCents * item.quantity,
      };
    }),
  );

  return lines.filter((line): line is CartLine => line !== null);
}
