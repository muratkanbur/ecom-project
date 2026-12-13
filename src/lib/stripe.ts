import "server-only";

import Stripe from "stripe";

const secretKey = process.env.STRIPE_SECRET_KEY;

if (!secretKey) {
  throw new Error("STRIPE_SECRET_KEY is not defined");
}

export const stripe = new Stripe(secretKey);

export async function createStripeProductWithPrice(input: {
  name: string;
  description: string;
  imageUrls: string[];
  active: boolean;
  currency: string;
  unitAmount: number;
}): Promise<{ productId: string; priceId: string }> {
  const product = await stripe.products.create({
    name: input.name,
    description: input.description,
    images: input.imageUrls.slice(0, 8),
    active: input.active,
    default_price_data: {
      currency: input.currency.toLowerCase(),
      unit_amount: input.unitAmount,
    },
  });

  if (typeof product.default_price !== "string") {
    throw new Error("Stripe did not return a default price.");
  }

  return { productId: product.id, priceId: product.default_price };
}

export async function archiveStripeProduct(productId: string): Promise<void> {
  await stripe.products.update(productId, { active: false });
}

export async function syncStripeProduct(input: {
  currentPriceId: string;
  name: string;
  description: string;
  imageUrls: string[];
  active: boolean;
  currency: string;
  unitAmount: number;
}): Promise<{ priceId: string }> {
  const currentPrice = await stripe.prices.retrieve(input.currentPriceId);
  const productId =
    typeof currentPrice.product === "string"
      ? currentPrice.product
      : currentPrice.product.id;

  const currency = input.currency.toLowerCase();
  const priceChanged =
    currentPrice.unit_amount !== input.unitAmount ||
    currentPrice.currency !== currency;

  let priceId = currentPrice.id;
  if (priceChanged) {
    const newPrice = await stripe.prices.create({
      product: productId,
      currency,
      unit_amount: input.unitAmount,
    });
    priceId = newPrice.id;
  }

  await stripe.products.update(productId, {
    name: input.name,
    description: input.description,
    images: input.imageUrls.slice(0, 8),
    active: input.active,
    ...(priceChanged ? { default_price: priceId } : {}),
  });

  if (priceChanged) {
    await stripe.prices.update(currentPrice.id, { active: false });
  }

  return { priceId };
}

export async function archiveStripeProductByPriceId(
  priceId: string,
): Promise<void> {
  const price = await stripe.prices.retrieve(priceId);
  const productId =
    typeof price.product === "string" ? price.product : price.product.id;

  await stripe.products.update(productId, { active: false });
}
