"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth0";
import { saveUserAddress, type UserAddress } from "@/lib/auth0-management";

export async function saveAddress(formData: FormData): Promise<void> {
  const user = await requireUser();

  if (!user.sub) {
    throw new Error("Authenticated user is missing an Auth0 user ID");
  }

  const street = formData.get("street");
  const city = formData.get("city");
  const postalCode = formData.get("postalCode");

  if (
    typeof street !== "string" ||
    typeof city !== "string" ||
    typeof postalCode !== "string"
  ) {
    redirect("/settings?error=invalid");
  }

  const address: UserAddress = {
    street: street.trim(),
    city: city.trim(),
    postalCode: postalCode.trim(),
  };

  if (
    address.street.length > 255 ||
    address.city.length > 100 ||
    address.postalCode.length > 32
  ) {
    redirect("/settings?error=invalid");
  }

  let saveFailed = false;

  try {
    await saveUserAddress(user.sub, address);
  } catch (error) {
    console.error("Failed to save address through the Management API:", error);
    saveFailed = true;
  }

  if (saveFailed) {
    redirect("/settings?error=save_failed");
  }

  redirect("/settings");
}
