import Link from "next/link";
import { redirect } from "next/navigation";
import type Stripe from "stripe";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { stripe } from "@/lib/stripe";

function formatAmount(amountCents: number, currency: string): string {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amountCents / 100);
}

async function getCheckoutSession(
  sessionId: string,
): Promise<Stripe.Checkout.Session | null> {
  try {
    return await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["line_items"],
    });
  } catch (error) {
    console.error("Could not retrieve checkout session:", error);
    return null;
  }
}

export default async function Success({
  searchParams,
}: PageProps<"/checkout/success">) {
  const { session_id } = await searchParams;

  if (typeof session_id !== "string" || !session_id.startsWith("cs_")) {
    redirect("/");
  }

  const session = await getCheckoutSession(session_id);

  if (!session || session.status === "open") {
    redirect("/");
  }

  if (session.status !== "complete") {
    return (
      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-6 py-16">
        <Card className="w-full max-w-lg text-center">
          <CardHeader className="px-8 pt-8">
            <CardTitle className="text-2xl">Payment not completed</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 px-8 pb-8">
            <p className="text-sm leading-6 text-muted-foreground">
              Your checkout session has expired. No payment was taken.
            </p>
            <Button
              render={<Link href="/" />}
              nativeButton={false}
              className="w-full"
            >
              Return to store
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  const lineItems = session.line_items?.data ?? [];

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-6 py-16">
      <Card className="w-full max-w-lg text-center">
        <CardHeader className="px-8 pt-8">
          <CardTitle className="text-2xl">Payment successful</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 px-8 pb-8">
          <p className="text-sm leading-6 text-muted-foreground">
            Thank you for your order! A confirmation email will be sent to{" "}
            <span className="font-medium text-foreground">
              {session.customer_details?.email ?? "your email address"}
            </span>
            .
          </p>

          {lineItems.length > 0 && (
            <ul className="divide-y divide-border rounded-lg border border-border text-left text-sm">
              {lineItems.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-4 px-4 py-3"
                >
                  <span>
                    {item.description} × {item.quantity ?? 1}
                  </span>
                  <span className="font-medium">
                    {formatAmount(item.amount_total, item.currency)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {session.amount_total !== null && session.currency && (
            <p className="text-sm font-semibold text-foreground">
              Total: {formatAmount(session.amount_total, session.currency)}
            </p>
          )}

          <Button
            render={<Link href="/" />}
            nativeButton={false}
            className="w-full"
          >
            Continue shopping
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
