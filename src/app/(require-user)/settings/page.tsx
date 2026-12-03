import { requireUser } from "@/lib/auth0";
import { getUserAddress } from "@/lib/auth0-management";
import { ProfileDetails } from "./profile-details";

export default async function UserSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{
    [key: string]: string | string[] | undefined;
  }>;
}) {
  const { error } = await searchParams;
  const user = await requireUser();

  if (!user.sub) {
    throw new Error("Authenticated user is missing an Auth0 user ID");
  }

  const address = await getUserAddress(user.sub);

  const errorMessage =
    error === "invalid"
      ? "Please check your information and try again."
      : error === "save_failed"
        ? "We couldn't save your changes. Please try again."
        : null;

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 p-6">
      <h1 className="mb-6 text-2xl font-semibold">Profile and Settings</h1>

      {errorMessage && (
        <p
          role="alert"
          className="mb-4 rounded-md border border-red-300 p-3 text-red-700"
        >
          {errorMessage}
        </p>
      )}

      <ProfileDetails name={user.name} email={user.email} address={address} />
    </main>
  );
}
