import { Button } from "../ui/button";

export function CheckoutButton({ disabled }: { disabled?: boolean }) {
  return (
    <form action="/api/checkout-session" method="POST">
      <Button type="submit" className="w-full" disabled={disabled}>
        Proceed to checkout
      </Button>
    </form>
  );
}
