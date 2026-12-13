"use server";

import { revalidatePath } from "next/cache";

import { MAX_QUANTITY_PER_ITEM, readCart, writeCart } from "@/lib/cart";
import { getProductById } from "@/lib/products";

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

function readProductId(formData: FormData): string | null {
  const productId = String(formData.get("productId") ?? "");
  return OBJECT_ID_PATTERN.test(productId) ? productId : null;
}

export async function addToCart(formData: FormData): Promise<void> {
  const productId = readProductId(formData);
  if (!productId) return;

  const product = await getProductById(productId);
  if (!product || !product.isActive || product.stock < 1) return;

  const maxQuantity = Math.min(MAX_QUANTITY_PER_ITEM, product.stock);
  const items = await readCart();
  const existing = items.find((item) => item.productId === productId);

  if (existing) {
    existing.quantity = Math.min(existing.quantity + 1, maxQuantity);
  } else {
    items.push({ productId, quantity: 1 });
  }

  await writeCart(items);
  revalidatePath("/", "layout");
}

export async function updateCartQuantity(formData: FormData): Promise<void> {
  const productId = readProductId(formData);
  const quantity = Number(formData.get("quantity"));
  if (!productId || !Number.isInteger(quantity)) return;

  const items = await readCart();

  if (quantity < 1) {
    await writeCart(items.filter((item) => item.productId !== productId));
    revalidatePath("/", "layout");
    return;
  }

  const product = await getProductById(productId);
  if (!product) return;

  const maxQuantity = Math.min(MAX_QUANTITY_PER_ITEM, product.stock);
  const nextItems = items.map((item) =>
    item.productId === productId
      ? { ...item, quantity: Math.min(quantity, maxQuantity) }
      : item,
  );

  await writeCart(nextItems);
  revalidatePath("/", "layout");
}

export async function removeFromCart(formData: FormData): Promise<void> {
  const productId = readProductId(formData);
  if (!productId) return;

  const items = await readCart();
  await writeCart(items.filter((item) => item.productId !== productId));
  revalidatePath("/", "layout");
}
