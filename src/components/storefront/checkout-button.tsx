import { Button } from "../ui/button";

export function CheckoutButton({
  productId,
  quantity,
}: {
  productId: string;
  quantity: number;
}) {
  return (
    <form action="/api/checkout-session" method="POST" className="ml-auto">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="quantity" value={quantity} />

      <Button type="submit" size="sm">
        Purchase now
      </Button>
    </form>
  );
}
