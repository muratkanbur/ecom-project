import { NextResponse } from "next/server";

import { getCartLines, readCart, writeCart } from "@/lib/cart";
import { stripe } from "@/lib/stripe";

export async function POST() {
  const baseUrl = process.env.APP_BASE_URL;
  if (!baseUrl) {
    console.error("APP_BASE_URL is not defined");
    return NextResponse.json(
      { error: "Checkout is not configured." },
      { status: 500 },
    );
  }

  const backToCart = (error: string) =>
    NextResponse.redirect(`${baseUrl}/cart?error=${error}`, 303);

  try {
    const items = await readCart();
    const lines = await getCartLines();

    if (lines.length === 0) {
      return NextResponse.redirect(`${baseUrl}/cart`, 303);
    }

    // Some products were deleted or deactivated: keep only the valid ones.
    if (lines.length !== items.length) {
      await writeCart(
        lines.map((line) => ({
          productId: line.product.id,
          quantity: line.quantity,
        })),
      );
      return backToCart("unavailable");
    }

    const currencies = new Set(lines.map((line) => line.product.currency));
    if (currencies.size > 1) {
      return backToCart("currency");
    }

    if (lines.some((line) => line.quantity > line.product.stock)) {
      return backToCart("stock");
    }

    const session = await stripe.checkout.sessions.create({
      line_items: lines.map((line) => ({
        price: line.product.stripePriceId,
        quantity: line.quantity,
      })),
      mode: "payment",
      success_url: `${baseUrl}/api/checkout-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/checkout/canceled`,
    });

    if (!session.url) {
      return backToCart("failed");
    }

    return NextResponse.redirect(session.url, 303);
  } catch (error) {
    console.error("Error creating checkout session:", error);
    return backToCart("failed");
  }
}

export async function GET() {
  return NextResponse.json({ error: "Method Not Allowed" }, { status: 405 });
}
