"use client";

import Link from "next/link";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";

import { deleteProduct, type DeleteProductState } from "./action";

export function DeleteProductForm({
  productId,
  productName,
}: {
  productId: string;
  productName: string;
}) {
  const action = deleteProduct.bind(null, productId);
  const [state, formAction, isPending] = useActionState<
    DeleteProductState | null,
    FormData
  >(action, null);

  if (state?.status === "deleted") {
    return (
      <div className="space-y-4">
        <p role="status">{state.message}</p>
        <Button render={<Link href="/admin/products" />} nativeButton={false}>
          Back to products
        </Button>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <p>
        Are you sure you want to permanently delete{" "}
        <strong>{productName}</strong> and its images?
      </p>

      {state?.status === "error" && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {state.message}
        </p>
      )}

      <div className="flex gap-3">
        <Button type="submit" variant="destructive" disabled={isPending}>
          {isPending ? "Deleting..." : "Delete product"}
        </Button>

        <Button
          render={<Link href="/admin/products" />}
          nativeButton={false}
          variant="outline"
          disabled={isPending}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
