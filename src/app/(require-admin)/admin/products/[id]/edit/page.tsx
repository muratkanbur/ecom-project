import { notFound } from "next/navigation";

import { getProductById } from "@/lib/products";

import { EditProductForm } from "./edit-form";
import { connection } from "next/server";

type EditProductPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditProductPage({
  params,
}: EditProductPageProps) {
  await connection();
  const { id } = await params;
  const product = await getProductById(id);

  if (!product) {
    notFound();
  }

  return (
    <main className="space-y-6 p-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Edit product
        </h1>
        <p className="text-sm text-muted-foreground">{product.name}</p>
      </div>
      <EditProductForm product={product} />
    </main>
  );
}
