import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { getUser } from "@/lib/supabase/server";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Keystone Launch Lab",
  description: "Walk in with an idea. Walk out with a plan, a deck and the understanding to pitch it.",
};

/** Reads the session, so it streams in behind a Suspense boundary. */
async function UserNav() {
  const user = await getUser();
  return user ? (
    <>
      <Link href="/ventures" className="hover:underline">
        My ventures
      </Link>
      <span className="text-muted-foreground hidden sm:inline">{user.email}</span>
      <form action="/auth/signout" method="post">
        <button className="text-muted-foreground hover:text-foreground">Sign out</button>
      </form>
    </>
  ) : (
    <Link href="/login" className="hover:underline">
      Sign in
    </Link>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <header className="border-b bg-card">
          <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
            <Link href="/" className="font-semibold tracking-tight">
              Keystone Launch Lab
            </Link>
            <nav className="flex items-center gap-4 text-sm">
              <Suspense fallback={null}>
                <UserNav />
              </Suspense>
            </nav>
          </div>
        </header>
        <main className="flex flex-1 flex-col">{children}</main>
        <footer className="text-muted-foreground border-t py-4 text-center text-xs">
          Keystone Launch Lab is an educational simulation, not legal, financial or investment advice.
        </footer>
      </body>
    </html>
  );
}
