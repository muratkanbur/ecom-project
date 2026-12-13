"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { X } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  ACCEPTED_IMAGE_ACCEPT_ATTR,
  MAX_IMAGE_BYTES,
  MAX_IMAGE_MB,
} from "@/lib/product-images";
import { Category, Currency } from "@/prisma/enums";
import { EU_CURRENCY_OPTIONS } from "@/types/currency";
import { PRODUCT_CATEGORY_OPTIONS } from "@/types/product";
import {
  createProduct,
  CreateProductFieldErrors,
  CreateProductFormValues,
  CreateProductState,
} from "./action";

const initialValues: CreateProductFormValues = {
  name: "",
  description: "",
  price: "",
  currency: Currency.members.EUR,
  category: Category.members.OTHER,
  stock: "0",
  isActive: true,
};

function fieldError(
  fieldErrors: CreateProductFieldErrors | undefined,
  field: keyof CreateProductFieldErrors,
) {
  return fieldErrors?.[field];
}

export function CreateProductForm() {
  const [formInstance, setFormInstance] = useState(0);

  return (
    <CreateProductFormInner
      key={formInstance}
      onCreateAnother={() => setFormInstance((n) => n + 1)}
    />
  );
}

function CreateProductFormInner({
  onCreateAnother,
}: {
  onCreateAnother: () => void;
}) {
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const imagesInputRef = useRef<HTMLInputElement>(null);
  const [imagePreviews, setImagePreviews] = useState<
    { file: File; url: string }[]
  >([]);
  const [state, formAction, isPending] = useActionState<
    CreateProductState | null,
    FormData
  >(createProduct, null);

  function syncInputFiles(files: File[]) {
    const dt = new DataTransfer();
    files.forEach((file) => dt.items.add(file));
    if (imagesInputRef.current) {
      imagesInputRef.current.files = dt.files;
    }
    setSelectedImages(files);
  }

  function removeImage(index: number) {
    syncInputFiles(selectedImages.filter((_, fileIndex) => fileIndex !== index));
  }

  useEffect(() => {
    const previews = selectedImages.map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }));

    const updateTimeout = window.setTimeout(
      () => setImagePreviews(previews),
      0,
    );

    return () => {
      window.clearTimeout(updateTimeout);
      previews.forEach(({ url }) => URL.revokeObjectURL(url));
    };
  }, [selectedImages]);

  useEffect(() => {
    if (!state || state.success) {
      return;
    }

    const restoreTimeout = window.setTimeout(
      () => syncInputFiles(selectedImages),
      0,
    );
    return () => window.clearTimeout(restoreTimeout);
  }, [state, selectedImages]);

  const values =
    state && !state.success ? (state.values ?? initialValues) : initialValues;
  const fieldErrors = state && !state.success ? state.fieldErrors : undefined;
  const formKey =
    state && !state.success && state.values
      ? `retry-${state.values.name}-${state.values.price}-${state.values.stock}`
      : "create-product";

  if (state?.success) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-foreground">
          Product created
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The product was saved to MongoDB and images were uploaded to Vercel
          Blob.
        </p>
        <p className="mt-4 text-sm">
          Product ID:{" "}
          <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
            {state.productId}
          </code>
        </p>
        <div className="mt-6 flex gap-3">
          <Button type="button" onClick={onCreateAnother}>
            Create another product
          </Button>
          <Button
            render={<Link href="/admin/products" />}
            nativeButton={false}
            variant="outline"
          >
            View all products
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form key={formKey} action={formAction} className="space-y-8">
      {state && !state.success ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {state.message}
        </div>
      ) : null}

      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Basic details
          </h2>
          <p className="text-sm text-muted-foreground">
            Core product information stored in the <code>products</code>{" "}
            collection.
          </p>
        </div>

        <div className="grid gap-4">
          <FormField
            id="name"
            label="Name"
            error={fieldError(fieldErrors, "name")}
          >
            <Input
              id="name"
              name="name"
              defaultValue={values.name}
              placeholder="Running shoes"
              required
              aria-invalid={Boolean(fieldError(fieldErrors, "name"))}
            />
          </FormField>

          <FormField
            id="description"
            label="Description"
            error={fieldError(fieldErrors, "description")}
          >
            <Textarea
              id="description"
              name="description"
              defaultValue={values.description}
              placeholder="Lightweight trainers for everyday runs."
              required
              aria-invalid={Boolean(fieldError(fieldErrors, "description"))}
            />
          </FormField>

          <FormField
            id="category"
            label="Category"
            error={fieldError(fieldErrors, "category")}
          >
            <select
              id="category"
              name="category"
              defaultValue={values.category}
              className={cn(
                "h-9 w-full rounded-lg border border-input bg-input/30 px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
                fieldError(fieldErrors, "category") && "border-destructive",
              )}
              required
              aria-invalid={Boolean(fieldError(fieldErrors, "category"))}
            >
              {PRODUCT_CATEGORY_OPTIONS.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </FormField>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Pricing & inventory
          </h2>
          <p className="text-sm text-muted-foreground">
            Price is entered in major units and stored as{" "}
            <code>priceCents</code> in the database.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <FormField
            id="price"
            label="Price"
            error={fieldError(fieldErrors, "price")}
            className="sm:col-span-1"
          >
            <Input
              id="price"
              name="price"
              type="text"
              inputMode="decimal"
              defaultValue={values.price}
              placeholder="19.99"
              required
              aria-invalid={Boolean(fieldError(fieldErrors, "price"))}
            />
          </FormField>

          <FormField
            id="currency"
            label="Currency"
            error={fieldError(fieldErrors, "currency")}
            className="sm:col-span-1"
          >
            <select
              id="currency"
              name="currency"
              defaultValue={values.currency}
              className={cn(
                "h-9 w-full rounded-lg border border-input bg-input/30 px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
                fieldError(fieldErrors, "currency") && "border-destructive",
              )}
              required
              aria-invalid={Boolean(fieldError(fieldErrors, "currency"))}
            >
              {EU_CURRENCY_OPTIONS.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            id="stock"
            label="Stock"
            error={fieldError(fieldErrors, "stock")}
            className="sm:col-span-1"
          >
            <Input
              id="stock"
              name="stock"
              type="number"
              min={0}
              step={1}
              defaultValue={values.stock}
              required
              aria-invalid={Boolean(fieldError(fieldErrors, "stock"))}
            />
          </FormField>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">Images</h2>
          <p className="text-sm text-muted-foreground">
            Files are uploaded to Vercel Blob; only the returned URLs are saved
            on the product. Max {MAX_IMAGE_MB} MB per image.
          </p>
        </div>

        <FormField
          id="images"
          label="Product images"
          error={fieldError(fieldErrors, "images")}
        >
          <Input
            id="images"
            name="images"
            type="file"
            accept={ACCEPTED_IMAGE_ACCEPT_ATTR}
            multiple
            required
            ref={imagesInputRef}
            aria-invalid={Boolean(fieldError(fieldErrors, "images"))}
            onChange={(event) => {
              const newlySelected = Array.from(event.target.files ?? []);
              const combined = [...selectedImages];

              newlySelected.forEach((file) => {
                const isDuplicate = combined.some(
                  (selected) =>
                    selected.name === file.name &&
                    selected.size === file.size &&
                    selected.lastModified === file.lastModified,
                );
                if (!isDuplicate) {
                  combined.push(file);
                }
              });

              syncInputFiles(combined);
            }}
          />
        </FormField>
        {selectedImages.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm">
                {selectedImages.length}{" "}
                {selectedImages.length === 1 ? "image" : "images"} selected ·{" "}
                {(
                  selectedImages.reduce((total, file) => total + file.size, 0) /
                  (1024 * 1024)
                ).toFixed(1)}{" "}
                MB
              </p>
              <div className="flex items-center gap-2">
                <p className="text-xs text-muted-foreground">
                  First image is the cover
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isPending}
                  onClick={() => syncInputFiles([])}
                >
                  Clear all
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {imagePreviews.map(({ file, url }, index) => {
                const isTooLarge = file.size > MAX_IMAGE_BYTES;

                return (
                  <div
                    key={`${file.name}-${file.lastModified}-${index}`}
                    className={cn(
                      "relative overflow-hidden rounded-lg border border-border",
                      isTooLarge && "border-destructive",
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={file.name}
                      className="h-24 w-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label={`Remove ${file.name}`}
                      disabled={isPending}
                      onClick={() => removeImage(index)}
                      className="absolute right-1 top-1 rounded-full border border-border bg-background/90 p-1 transition-colors hover:bg-destructive hover:text-white disabled:pointer-events-none disabled:opacity-50"
                    >
                      <X aria-hidden="true" className="size-3" />
                    </button>
                    {index === 0 && (
                      <span className="absolute left-1 top-1 rounded bg-muted px-1.5 py-0.5 text-xs">
                        Cover
                      </span>
                    )}
                    <div className="space-y-0.5 p-2">
                      <p className="truncate text-xs" title={file.name}>
                        {file.name}
                      </p>
                      <p
                        className={cn(
                          "text-xs text-muted-foreground",
                          isTooLarge && "text-destructive",
                        )}
                      >
                        {(file.size / (1024 * 1024)).toFixed(1)} MB
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Visibility
          </h2>
          <p className="text-sm text-muted-foreground">
            Inactive products stay in the database but can be hidden from the
            storefront later.
          </p>
        </div>

        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            name="isActive"
            defaultChecked={values.isActive}
            className="size-4 rounded border border-input accent-primary"
          />
          <span>Product is active and visible in the store</span>
        </label>
      </section>

      <div className="flex items-center gap-3 border-t border-border pt-6">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Creating product..." : "Create product"}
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

function FormField({
  id,
  label,
  error,
  className,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("grid gap-2", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
