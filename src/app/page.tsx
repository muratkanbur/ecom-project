import { auth0 } from "@/lib/auth0";

export default async function Home() {
  const session = await auth0.getSession();
  const user = session?.user;

  return (
    <div className="flex flex-col flex-1 items-center justify-center font-sans">
      {user && <p>{user.name}</p>}
      {user ? (
        <a
          href="/auth/logout"
          className="w-full text-center inline-block px-6 py-3 bg-primary text-primary-foreground hover:bg-primary/90 font-medium rounded-full text-[14px] transition-colors"
        >
          Logout
        </a>
      ) : (
        <a
          href="/auth/login"
          className="w-full text-center inline-block px-6 py-3 bg-primary text-primary-foreground hover:bg-primary/90 font-medium rounded-full text-[14px] transition-colors"
        >
          Login
        </a>
      )}
    </div>
  );
}
