"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ACCEPTED_IMAGE_ACCEPT_ATTR, MAX_IMAGE_MB } from "@/lib/product-images";
import { EU_CURRENCY_OPTIONS } from "@/types/currency";
import { PRODUCT_CATEGORY_OPTIONS, type Product } from "@/types/product";

import { editProduct, type EditProductState } from "./action";

export function EditProductForm({ product }: { product: Product }) {
  const action = editProduct.bind(null, product.id);
  const [state, formAction, isPending] = useActionState<
    EditProductState | null,
    FormData
  >(action, null);

  if (state?.success) {
    return (
      <div className="space-y-4 rounded-xl border border-border p-6">
        <p role="status">{state.message}</p>
        <Button render={<Link href="/admin/products" />} nativeButton={false}>
          Back to products
        </Button>
      </div>
    );
  }

  const fieldError = (field: string) =>
    state && !state.success ? state.fieldErrors?.[field] : undefined;

  return (
    <form
      action={formAction}
      encType="multipart/form-data"
      className="max-w-3xl space-y-6"
    >
      {state && !state.success && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {state.message}
        </p>
      )}

      <div className="grid gap-2">
        <label htmlFor="name">Name</label>
        <Input
          id="name"
          name="name"
          defaultValue={product.name}
          required
          aria-invalid={Boolean(fieldError("name"))}
        />
        {fieldError("name") && (
          <p className="text-sm text-destructive">{fieldError("name")}</p>
        )}
      </div>

      <div className="grid gap-2">
        <label htmlFor="description">Description</label>
        <Textarea
          id="description"
          name="description"
          defaultValue={product.description}
          required
          aria-invalid={Boolean(fieldError("description"))}
        />
        {fieldError("description") && (
          <p className="text-sm text-destructive">
            {fieldError("description")}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="grid gap-2">
          <label htmlFor="price">Price</label>
          <Input
            id="price"
            name="price"
            inputMode="decimal"
            defaultValue={(product.priceCents / 100).toFixed(2)}
            required
            aria-invalid={Boolean(fieldError("price"))}
          />
          {fieldError("price") && (
            <p className="text-sm text-destructive">{fieldError("price")}</p>
          )}
        </div>

        <div className="grid gap-2">
          <label htmlFor="currency">Currency</label>
          <select
            id="currency"
            name="currency"
            defaultValue={product.currency}
            className="h-9 rounded-lg border border-input bg-input/30 px-3 text-sm"
            required
          >
            {EU_CURRENCY_OPTIONS.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-2">
          <label htmlFor="stock">Stock</label>
          <Input
            id="stock"
            name="stock"
            type="number"
            min={0}
            step={1}
            defaultValue={product.stock}
            required
            aria-invalid={Boolean(fieldError("stock"))}
          />
          {fieldError("stock") && (
            <p className="text-sm text-destructive">{fieldError("stock")}</p>
          )}
        </div>
      </div>

      <div className="grid gap-2">
        <label htmlFor="category">Category</label>
        <select
          id="category"
          name="category"
          defaultValue={product.category}
          className="h-9 rounded-lg border border-input bg-input/30 px-3 text-sm"
          required
        >
          {PRODUCT_CATEGORY_OPTIONS.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <section className="space-y-3">
        <h2 className="font-semibold">Current images</h2>

        {product.imageUrls.length === 0 ? (
          <p className="text-sm text-muted-foreground">No images uploaded.</p>
        ) : (
          <div className="flex flex-wrap gap-4">
            {product.imageUrls.map((url, index) => (
              <label
                key={url}
                className="grid gap-2 rounded-lg border border-border p-3"
              >
                <Image
                  src={url}
                  alt={`${product.name} image ${index + 1}`}
                  width={160}
                  height={120}
                  unoptimized
                  className="h-30 w-40 rounded object-cover"
                />
                <span className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    name="keepImageUrls"
                    value={url}
                    defaultChecked
                  />
                  Keep this image
                </span>
              </label>
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-2">
        <label htmlFor="newImages">Add images</label>
        <Input
          id="newImages"
          name="newImages"
          type="file"
          accept={ACCEPTED_IMAGE_ACCEPT_ATTR}
          multiple
          aria-invalid={Boolean(fieldError("images"))}
        />
        <p className="text-sm text-muted-foreground">
          Select images to add. Each image can be up to {MAX_IMAGE_MB} MB.
        </p>
        {fieldError("images") && (
          <p className="text-sm text-destructive">{fieldError("images")}</p>
        )}
      </div>

      <label className="flex items-center gap-3 text-sm">
        <input
          type="checkbox"
          name="isActive"
          defaultChecked={product.isActive}
          className="size-4"
        />
        Product is active
      </label>

      <div className="flex gap-3 border-t border-border pt-5">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving..." : "Save changes"}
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
