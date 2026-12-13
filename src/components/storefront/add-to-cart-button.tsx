"use client";

import { useFormStatus } from "react-dom";

import { addToCart } from "@/app/cart/actions";
import { Button } from "@/components/ui/button";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Adding..." : "Add to cart"}
    </Button>
  );
}

export function AddToCartButton({ productId }: { productId: string }) {
  return (
    <form action={addToCart} className="ml-auto">
      <input type="hidden" name="productId" value={productId} />
      <SubmitButton />
    </form>
  );
}
