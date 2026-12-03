import Link from "next/link";

export default function ForbiddenPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-12">
      <div className="text-center">
        <p className="font-semibold text-red-600">403</p>
        <h1 className="mt-2 text-3xl font-bold">
          You don’t have permission to access this page
        </h1>
        <p className="mt-4 text-zinc-600">
          This resource is only available to authorized users.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-full bg-zinc-900 px-6 py-3 text-white hover:opacity-90"
        >
          Return to home
        </Link>
      </div>
    </main>
  );
}
