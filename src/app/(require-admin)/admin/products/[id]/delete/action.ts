"use server";

import { del } from "@vercel/blob";
import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth0";
import { getProductById } from "@/lib/products";
import { db } from "@/prisma/db";
import { archiveStripeProductAndPrice } from "@/lib/stripe";

export type DeleteProductState =
  { status: "deleted"; message: string } | { status: "error"; message: string };

export async function deleteProduct(
  productId: string,
  _previousState: DeleteProductState | null,
  _formData: FormData,
): Promise<DeleteProductState> {
  await requireAdmin();

  const product = await getProductById(productId);

  if (!product) {
    return { status: "error", message: "Product not found." };
  }

  try {
    await db.orm.products.where({ id: productId }).delete();
  } catch (error) {
    console.error("Product deletion failed:", error);
    return {
      status: "error",
      message: "Product could not be deleted. Please try again.",
    };
  }

  revalidatePath("/admin/products");

  if (product.stripeProductId && product.stripePriceId) {
    await archiveStripeProductAndPrice(
      product.stripeProductId,
      product.stripePriceId,
    ).catch((error) =>
      console.error(
        "Product deleted, but Stripe product/price could not be archived:",
        error,
      ),
    );
  }
  if (product.imageUrls.length > 0) {
    try {
      await del(product.imageUrls);
    } catch (error) {
      console.error("Product deleted, but Blob image cleanup failed:", error);
      return {
        status: "deleted",
        message:
          "Product was deleted, but some images could not be removed from Blob. Delete those images from the Vercel Blob dashboard.",
      };
    }
  }

  return {
    status: "deleted",
    message: "Product and its images were deleted successfully.",
  };
}
