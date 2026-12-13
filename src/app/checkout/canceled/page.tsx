import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function CheckoutCanceledPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-6 py-16">
      <Card className="w-full max-w-lg text-center">
        <CardHeader className="px-8 pt-8">
          <CardTitle className="text-2xl">Checkout canceled</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 px-8 pb-8">
          <p className="text-sm leading-6 text-muted-foreground">
            Your checkout was canceled. You can return to the store and try
            again.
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
