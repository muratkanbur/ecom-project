import { NextResponse, type NextRequest } from "next/server";

import { clearCart } from "@/lib/cart";
import { stripe } from "@/lib/stripe";

// Stripe redirects here after payment. If the payment is complete,
// the cart cookie is cleared, then the user goes to the success page.
export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get("session_id");
  const target = new URL("/checkout/success", request.url);

  if (sessionId?.startsWith("cs_")) {
    target.searchParams.set("session_id", sessionId);

    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      if (session.status === "complete") {
        await clearCart();
      }
    } catch (error) {
      console.error("Could not verify checkout session:", error);
    }
  }

  return NextResponse.redirect(target, 303);
}
