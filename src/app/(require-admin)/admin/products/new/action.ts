"use server";

import { priceStringToCents } from "@/types/currency";
import { addProduct } from "@/lib/products";
import {
  createProductFormSchema,
  createProductImagesSchema,
} from "@/lib/validation";
import { Category, Currency } from "@/prisma/enums";
import { del, put } from "@vercel/blob";
import { requireAdmin } from "@/lib/auth0";

import {
  archiveStripeProduct,
  createStripeProductWithPrice,
} from "@/lib/stripe";

export type CreateProductFormValues = {
  name: string;
  description: string;
  price: string;
  currency: Currency;
  category: Category;
  stock: string;
  isActive: boolean;
};

export type CreateProductFieldErrors = Partial<
  Record<keyof CreateProductFormValues | "images", string>
>;

export type CreateProductState =
  | { success: true; productId: string }
  | {
      success: false;
      message: string;
      values?: CreateProductFormValues;
      fieldErrors?: CreateProductFieldErrors;
    };

function parseFormValues(formData: FormData): CreateProductFormValues {
  return {
    name: String(formData.get("name") ?? ""),
    description: String(formData.get("description") ?? ""),
    price: String(formData.get("price") ?? ""),
    currency: String(formData.get("currency") ?? "") as Currency,
    category: String(formData.get("category") ?? "") as Category,
    stock: String(formData.get("stock") ?? ""),
    isActive: formData.get("isActive") === "on",
  };
}

function flattenFieldErrors(
  fieldErrors: Record<string, string[] | undefined>,
): CreateProductFieldErrors {
  return Object.fromEntries(
    Object.entries(fieldErrors).map(([key, messages]) => [
      key,
      messages?.[0] ?? "",
    ]),
  ) as CreateProductFieldErrors;
}

export async function createProduct(
  _prevState: CreateProductState | null,
  formData: FormData,
): Promise<CreateProductState> {
  await requireAdmin();
  const values = parseFormValues(formData);

  const parsed = createProductFormSchema.safeParse(values);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the errors below.",
      values,
      fieldErrors: flattenFieldErrors(parsed.error.flatten().fieldErrors),
    };
  }

  const images = formData
    .getAll("images")
    .filter((entry): entry is File => entry instanceof File);
  const imagesParsed = createProductImagesSchema.safeParse(images);
  if (!imagesParsed.success) {
    return {
      success: false,
      message: "Please fix the errors below.",
      values,
      fieldErrors: {
        images: imagesParsed.error.issues[0]?.message ?? "Invalid images",
      },
    };
  }

  let imageUrls: string[];
  try {
    imageUrls = await Promise.all(
      images.map(async (image) => {
        // example image name: products/image-name-rand-suffix.jpeg
        const blob = await put(image.name, image, {
          access: "public",
          addRandomSuffix: true,
        });
        return blob.url;
      }),
    );
  } catch (error) {
    console.error(error);
    return {
      success: false,
      message: "Image upload failed. Please try again.",
      values,
      fieldErrors: { images: "Could not upload images." },
    };
  }

  const priceCents = priceStringToCents(parsed.data.price);

  const stripeIds = await createStripeProductWithPrice({
    name: parsed.data.name,
    description: parsed.data.description,
    imageUrls,
    active: parsed.data.isActive,
    currency: parsed.data.currency,
    unitAmount: priceCents,
  }).catch((error) => {
    console.error("Stripe product creation failed:", error);
    return null;
  });

  if (!stripeIds) {
    await del(imageUrls).catch((cleanupError) =>
      console.error("Could not clean up uploaded images:", cleanupError),
    );
    return {
      success: false,
      message: "Product could not be created in Stripe. Please try again.",
      values,
    };
  }

  const product = await addProduct({
    name: parsed.data.name,
    description: parsed.data.description,
    priceCents,
    stripeProductId: stripeIds.productId,
    stripePriceId: stripeIds.priceId,
    currency: parsed.data.currency,
    category: parsed.data.category,
    stock: parseInt(parsed.data.stock, 10),
    imageUrls,
    isActive: parsed.data.isActive,
  }).catch((error) => {
    console.error("Saving product to the database failed:", error);
    return null;
  });

  if (!product) {
    await archiveStripeProduct(stripeIds.productId).catch((cleanupError) =>
      console.error("Could not archive Stripe product:", cleanupError),
    );
    await del(imageUrls).catch((cleanupError) =>
      console.error("Could not clean up uploaded images:", cleanupError),
    );
    return {
      success: false,
      message: "Product could not be created. Please try again.",
      values,
    };
  }

  return {
    success: true,
    productId: product.id,
  };
}
