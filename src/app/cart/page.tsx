import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getCartLines, MAX_QUANTITY_PER_ITEM } from "@/lib/cart";
import { formatPrice } from "@/types/currency";

import { removeFromCart, updateCartQuantity } from "./actions";
import { CheckoutButton } from "@/components/storefront/checkout-button";

export const metadata = {
  title: "Cart",
};

const CHECKOUT_ERRORS: Record<string, string> = {
  unavailable:
    "Some products are no longer available and were removed from your cart.",
  currency:
    "Your cart contains products in different currencies. Please keep products of a single currency.",
  stock: "Some quantities exceed the available stock. Please adjust your cart.",
  failed: "Checkout could not be started. Please try again.",
};

export default async function CartPage({ searchParams }: PageProps<"/cart">) {
  await connection();
  const { error } = await searchParams;
  const errorMessage =
    typeof error === "string" ? CHECKOUT_ERRORS[error] : undefined;
  const lines = await getCartLines();

  if (lines.length === 0) {
    return (
      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-6 py-16">
        <Card className="w-full max-w-lg text-center">
          <CardHeader className="px-8 pt-8">
            <CardTitle className="text-2xl">Your cart is empty</CardTitle>
          </CardHeader>
          <CardContent className="px-8 pb-8">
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

  const currencies = new Set(lines.map((line) => line.product.currency));
  const hasMixedCurrencies = currencies.size > 1;
  const currency = lines[0].product.currency;
  const totalCents = lines.reduce((sum, line) => sum + line.lineTotalCents, 0);

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-6 py-10">
      <h1 className="text-2xl font-semibold tracking-tight text-foreground">
        Your cart
      </h1>
      {errorMessage && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {errorMessage}
        </p>
      )}
      <Card>
        <CardContent className="divide-y divide-border p-0">
          {lines.map(({ product, quantity, lineTotalCents }) => {
            const maxQuantity = Math.min(MAX_QUANTITY_PER_ITEM, product.stock);

            return (
              <div key={product.id} className="flex items-center gap-4 p-4">
                <div className="relative size-16 shrink-0 overflow-hidden rounded-md bg-muted">
                  {product.imageUrls[0] && (
                    <Image
                      src={product.imageUrls[0]}
                      alt={product.name}
                      fill
                      className="object-cover"
                      sizes="64px"
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-foreground">
                    {product.name}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {formatPrice(product.priceCents, product.currency)} each
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <form action={updateCartQuantity}>
                    <input type="hidden" name="productId" value={product.id} />
                    <input type="hidden" name="quantity" value={quantity - 1} />
                    <Button
                      type="submit"
                      size="sm"
                      variant="outline"
                      aria-label="Decrease quantity"
                    >
                      −
                    </Button>
                  </form>
                  <span className="w-6 text-center">{quantity}</span>
                  <form action={updateCartQuantity}>
                    <input type="hidden" name="productId" value={product.id} />
                    <input type="hidden" name="quantity" value={quantity + 1} />
                    <Button
                      type="submit"
                      size="sm"
                      variant="outline"
                      aria-label="Increase quantity"
                      disabled={quantity >= maxQuantity}
                    >
                      +
                    </Button>
                  </form>
                </div>

                <p className="w-24 text-right font-medium text-foreground">
                  {formatPrice(lineTotalCents, product.currency)}
                </p>

                <form action={removeFromCart}>
                  <input type="hidden" name="productId" value={product.id} />
                  <Button type="submit" size="sm" variant="ghost">
                    Remove
                  </Button>
                </form>
              </div>
            );
          })}
        </CardContent>

        <CardFooter className="flex-col items-stretch gap-3 border-t border-border pt-4">
          {hasMixedCurrencies ? (
            <p className="text-sm text-destructive">
              Your cart contains products in different currencies. Stripe can
              only charge one currency per payment, so please keep products of a
              single currency in your cart.
            </p>
          ) : (
            <div className="flex justify-between text-lg font-semibold text-foreground">
              <span>Total</span>
              <span>{formatPrice(totalCents, currency)}</span>
            </div>
          )}
          <CheckoutButton disabled={hasMixedCurrencies} />
        </CardFooter>
      </Card>
    </main>
  );
}
