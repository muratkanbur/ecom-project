import { parseStorefrontFiltersFromSearchParams } from "@/lib/validation";
import { FieldOutputTypes } from "@/prisma/contract";
import { db } from "@/prisma/db";
import { Category } from "@/prisma/enums";
import { Product, ProductSort } from "@/types/product";

type DbProduct = FieldOutputTypes["__unbound__"]["Product"];

export function toAppProduct(product: DbProduct): Product {
  return {
    id: String(product.id),
    name: product.name,
    description: product.description,
    priceCents: product.priceCents,
    stripeProductId: product.stripeProductId,
    stripePriceId: product.stripePriceId,
    currency: product.currency,
    category: product.category,
    stock: product.stock,
    imageUrls: [...product.imageUrls],
    isActive: product.isActive,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  };
}

export type GetStorefrontProductsFilters = {
  category?: Category | "all";
  sort?: ProductSort;
};

export async function getStorefrontProducts(
  filters: GetStorefrontProductsFilters = {},
): Promise<Product[]> {
  const { category = "all", sort = ProductSort.NAME_ASC } = filters;

  const rows = await db.orm.products.all();
  const products = rows
    .map(toAppProduct)
    .filter((product) => product.isActive)
    .filter((product) => category === "all" || product.category === category);

  return products.sort((a, b) => {
    switch (sort) {
      case ProductSort.NAME_DESC:
        return b.name.localeCompare(a.name);
      case ProductSort.PRICE_ASC:
        return a.priceCents - b.priceCents;
      case ProductSort.PRICE_DESC:
        return b.priceCents - a.priceCents;
      default:
        return a.name.localeCompare(b.name);
    }
  });
}

export async function getAllProducts(): Promise<Product[]> {
  const products = await db.orm.products.all();
  return products.map(toAppProduct);
}

export async function getProductById(id: string): Promise<Product | null> {
  const product = await db.orm.products.where({ id }).first();

  return product ? toAppProduct(product) : null;
}

export function parseStorefrontFilters(
  searchParams: Record<string, string | string[] | undefined>,
): { categoryValue: Category | "all"; sortValue: ProductSort } {
  const { category, sort } =
    parseStorefrontFiltersFromSearchParams(searchParams);

  return { categoryValue: category, sortValue: sort };
}

export async function addProduct(
  product: Omit<Product, "id" | "createdAt" | "updatedAt">,
): Promise<Product | null> {
  const now = new Date();

  const createdProduct = await db.orm.products.create({
    name: product.name,
    description: product.description,
    priceCents: product.priceCents,
    stripeProductId: product.stripeProductId,
    stripePriceId: product.stripePriceId,
    currency: product.currency,
    category: product.category,
    stock: product.stock,
    imageUrls: product.imageUrls,
    isActive: product.isActive,
    createdAt: now,
    updatedAt: now,
  });

  return toAppProduct(createdProduct);
}

export async function updateProduct(
  id: string,
  product: Omit<
    Product,
    "id" | "stripeProductId" | "stripePriceId" | "createdAt" | "updatedAt"
  > & { stripePriceId?: string },
): Promise<Product | null> {
  await db.orm.products.where({ id }).update({
    name: product.name,
    description: product.description,
    priceCents: product.priceCents,
    ...(product.stripePriceId ? { stripePriceId: product.stripePriceId } : {}),
    currency: product.currency,
    category: product.category,
    stock: product.stock,
    imageUrls: product.imageUrls,
    isActive: product.isActive,
    updatedAt: new Date(),
  });

  return getProductById(id);
}
