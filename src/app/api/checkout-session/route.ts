import { NextResponse } from "next/server";

import { getProductById } from "@/lib/products";
import { stripe } from "@/lib/stripe";
import { createCheckoutSessionData } from "@/lib/validation/product";

export async function POST(request: Request) {
  const baseUrl = process.env.APP_BASE_URL;
  if (!baseUrl) {
    console.error("APP_BASE_URL is not defined");
    return NextResponse.json(
      { error: "Checkout is not configured." },
      { status: 500 },
    );
  }

  try {
    const formData = await request.formData();
    const parsed = createCheckoutSessionData.safeParse({
      productId: formData.get("productId"),
      quantity: formData.get("quantity"),
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid checkout data." },
        { status: 400 },
      );
    }

    const product = await getProductById(parsed.data.productId);

    if (!product || !product.isActive || !product.stripePriceId) {
      return NextResponse.json(
        { error: "Product is not available." },
        { status: 404 },
      );
    }

    if (product.stock < parsed.data.quantity) {
      return NextResponse.json({ error: "Not enough stock." }, { status: 409 });
    }

    const session = await stripe.checkout.sessions.create({
      line_items: [
        { price: product.stripePriceId, quantity: parsed.data.quantity },
      ],
      mode: "payment",
      metadata: { productId: product.id },
      success_url: `${baseUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/checkout/canceled`,
    });

    if (!session.url) {
      return NextResponse.json(
        { error: "Checkout URL could not be created." },
        { status: 500 },
      );
    }

    return NextResponse.redirect(session.url, 303);
  } catch (error) {
    console.error("Error creating checkout session:", error);
    return NextResponse.json(
      { error: "An error occurred while creating the checkout session." },
      { status: 500 },
    );
  }
}

export async function GET() {
  return NextResponse.json({ error: "Method Not Allowed" }, { status: 405 });
}
