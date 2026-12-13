import { Skeleton } from "@/components/ui/skeleton";
import { getStorefrontProducts } from "@/lib/products";
import type { Category } from "@/prisma/enums";
import type { ProductSort } from "@/types/product";
import { ProductCard } from "./product-card";
type ProductGridProps = {
  category: Category | "all";
  sort: ProductSort;
};
import { connection } from "next/server";

export async function ProductGrid({ category, sort }: ProductGridProps) {
  await connection();
  const products = await getStorefrontProducts({
    category: category === "all" ? "all" : category,
    sort,
  });

  if (products.length === 0) {
    return (
      <div className="flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 px-6 py-12 text-center">
        <p className="text-sm font-medium text-foreground">
          No products available yet
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {category === "all"
            ? "Check back soon — new items will appear here."
            : "No products in this category. Try another filter."}
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          id={product.id}
          name={product.name}
          description={product.description}
          priceCents={product.priceCents}
          currency={product.currency}
          category={product.category}
          imageUrl={product.imageUrls[0]}
        />
      ))}
    </div>
  );
}
