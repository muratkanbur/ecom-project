"use server";

import { del, put } from "@vercel/blob";
import { z } from "zod";

import { requireAdmin } from "@/lib/auth0";
import { getProductById, updateProduct } from "@/lib/products";
import { createProductFormSchema } from "@/lib/validation";
import { productImageFileSchema } from "@/lib/validation/product";
import { priceStringToCents } from "@/types/currency";
import { Category, Currency } from "@/prisma/enums";
import { syncStripeProduct } from "@/lib/stripe";

export type EditProductState =
  | { success: true; message: string }
  | {
      success: false;
      message: string;
      fieldErrors?: Record<string, string>;
    };

export async function editProduct(
  productId: string,
  _previousState: EditProductState | null,
  formData: FormData,
): Promise<EditProductState> {
  await requireAdmin();

  const product = await getProductById(productId);
  if (!product) {
    return { success: false, message: "Product not found." };
  }

  const parsed = createProductFormSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    description: String(formData.get("description") ?? ""),
    price: String(formData.get("price") ?? ""),
    currency: String(formData.get("currency") ?? "") as Currency,
    category: String(formData.get("category") ?? "") as Category,
    stock: String(formData.get("stock") ?? ""),
    isActive: formData.get("isActive") === "on",
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const [field, messages] of Object.entries(
      parsed.error.flatten().fieldErrors,
    )) {
      if (messages?.[0]) fieldErrors[field] = messages[0];
    }

    return {
      success: false,
      message: "Please fix the errors below.",
      fieldErrors,
    };
  }

  const selectedUrls = formData
    .getAll("keepImageUrls")
    .filter((value): value is string => typeof value === "string");

  // Only keep URLs that already belong to this product.
  const keptImageUrls = product.imageUrls.filter((url) =>
    selectedUrls.includes(url),
  );

  const newImages = formData
    .getAll("newImages")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);

  const validatedImages = z.array(productImageFileSchema).safeParse(newImages);
  if (!validatedImages.success) {
    return {
      success: false,
      message:
        validatedImages.error.issues[0]?.message ?? "Invalid image files.",
      fieldErrors: { images: "Check the selected image files." },
    };
  }

  if (keptImageUrls.length === 0 && newImages.length === 0) {
    return {
      success: false,
      message: "A product must have at least one image.",
      fieldErrors: { images: "Keep or upload at least one image." },
    };
  }

  let uploadedImageUrls: string[];
  try {
    uploadedImageUrls = await Promise.all(
      newImages.map(async (image) => {
        const blob = await put(image.name, image, {
          access: "public",
          addRandomSuffix: true,
        });
        return blob.url;
      }),
    );
  } catch (error) {
    console.error("Product image upload failed:", error);
    return {
      success: false,
      message: "Image upload failed. Please try again.",
      fieldErrors: { images: "Could not upload the selected images." },
    };
  }

  const removedImageUrls = product.imageUrls.filter(
    (url) => !keptImageUrls.includes(url),
  );

  const priceCents = priceStringToCents(parsed.data.price);
  const nextImageUrls = [...keptImageUrls, ...uploadedImageUrls];

  const stripeResult = await syncStripeProduct({
    stripeProductId: product.stripeProductId,
    currentPriceId: product.stripePriceId,
    name: parsed.data.name,
    description: parsed.data.description,
    imageUrls: nextImageUrls,
    active: parsed.data.isActive,
    currency: parsed.data.currency,
    unitAmount: priceCents,
  }).catch((error) => {
    console.error("Stripe product update failed:", error);
    return null;
  });

  if (!stripeResult) {
    if (uploadedImageUrls.length > 0) {
      await del(uploadedImageUrls).catch((cleanupError) =>
        console.error("Could not clean up uploaded images:", cleanupError),
      );
    }
    return {
      success: false,
      message: "Product could not be updated in Stripe. Please try again.",
    };
  }

  let updatedProduct;
  try {
    updatedProduct = await updateProduct(productId, {
      name: parsed.data.name,
      description: parsed.data.description,
      priceCents,
      stripePriceId: stripeResult.priceId,
      currency: parsed.data.currency,
      category: parsed.data.category,
      stock: Number(parsed.data.stock),
      imageUrls: nextImageUrls,
      isActive: parsed.data.isActive,
    });
  } catch (error) {
    console.error("Product update failed:", error);

    if (uploadedImageUrls.length > 0) {
      try {
        await del(uploadedImageUrls);
      } catch (cleanupError) {
        console.error(
          "Could not clean up newly uploaded images:",
          cleanupError,
        );
      }
    }

    return {
      success: false,
      message: "Product could not be updated. Please try again.",
    };
  }

  if (!updatedProduct) {
    return {
      success: false,
      message: "Product could not be found after updating.",
    };
  }

  if (removedImageUrls.length > 0) {
    try {
      await del(removedImageUrls);
    } catch (error) {
      console.error("Product updated, but old image cleanup failed:", error);
      return {
        success: true,
        message:
          "Product updated, but one or more removed images could not be deleted from Blob.",
      };
    }
  }

  return { success: true, message: "Product updated successfully." };
}
