import { Suspense } from "react";

import { ProductCatalog } from "@/components/storefront/product-catalog";
import { ProductGridSkeleton } from "@/components/storefront/product-grid-skeleton";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
      <h1 className="mb-6 text-2xl font-semibold">Products</h1>
      <Suspense fallback={<ProductGridSkeleton />}>
        <Catalog searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Catalog({
  searchParams,
}: {
  searchParams: PageProps<"/">["searchParams"];
}) {
  const params = await searchParams;
  return <ProductCatalog searchParams={params} />;
}
