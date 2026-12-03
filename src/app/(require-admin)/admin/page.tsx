import { requireAdmin, requireUser } from "@/lib/auth0";

export default async function AdminHomePage() {
  await requireAdmin();
  return <p>This is admin home page</p>;
}
