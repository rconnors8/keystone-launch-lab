import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { BrandLink } from "@/components/brand";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { getUser } from "@/lib/supabase/server";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const DESCRIPTION =
  "A startup simulation that takes founders from raw idea to investor ready company, then matches the best ventures with the investors most likely to back them.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://keystonelaunch.netlify.app"),
  title: { default: "Keystone Launch Lab", template: "%s · Keystone Launch Lab" },
  description: DESCRIPTION,
  openGraph: { title: "Keystone Launch Lab", description: DESCRIPTION, siteName: "Keystone Launch Lab", type: "website" },
  twitter: { card: "summary_large_image", title: "Keystone Launch Lab", description: DESCRIPTION },
};

export const viewport: Viewport = { themeColor: "#0b0b0e" };

const NAV = [
  { href: "/#how", label: "How it works" },
  { href: "/#investors", label: "For investors" },
  { href: "/demo", label: "Demo" },
];

/** Reads the session, so it streams in behind a Suspense boundary. */
async function UserNav({ mobile = false }: { mobile?: boolean }) {
  const user = await getUser();
  const box = mobile ? "btn-outline w-full" : "label-mono rounded-md border border-white/25 px-3 py-2 hover:bg-secondary";
  return user ? (
    <>
      <Link href="/ventures" className={box}>
        My ventures
      </Link>
      <form action="/auth/signout" method="post" className={mobile ? "w-full" : ""}>
        <button className={mobile ? "btn-outline w-full" : "label-mono text-muted-foreground hover:text-foreground px-2 py-2"}>
          Sign out
        </button>
      </form>
    </>
  ) : (
    <>
      <Link href="/login" className={mobile ? "btn-outline w-full" : "label-mono bg-secondary rounded-md px-3 py-2 hover:brightness-125"}>
        Sign in
      </Link>
      <Link href="/login" className={mobile ? "btn-primary w-full" : "label-mono rounded-md border border-white/25 px-3 py-2 hover:bg-secondary"}>
        Start free
      </Link>
    </>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`dark ${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <head>
        {/* Marks JS as on before paint, so scroll reveals start hidden only when they can run. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body className="flex min-h-full flex-col">
        <ScrollReveal />
        <header className="bg-background/70 sticky top-0 z-40 border-b backdrop-blur-xl backdrop-saturate-150">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
            <BrandLink />
            <nav className="hidden items-center gap-6 md:flex" aria-label="Main">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="label-mono text-foreground/80 hover:text-foreground">
                  {n.label}
                </Link>
              ))}
              <div className="flex items-center gap-3">
                <Suspense fallback={null}>
                  <UserNav />
                </Suspense>
              </div>
            </nav>
            <details className="group md:hidden">
              <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-sm [&::-webkit-details-marker]:hidden" aria-label="Menu">
                <svg viewBox="0 0 24 24" className="h-5 w-5 group-open:hidden" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
                <svg viewBox="0 0 24 24" className="hidden h-5 w-5 group-open:block" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </summary>
              <div className="bg-background absolute inset-x-0 top-16 flex flex-col gap-3 border-b px-5 pt-4 pb-6">
                {NAV.map((n) => (
                  <Link key={n.href} href={n.href} className="label-mono border-b py-3 text-sm">
                    {n.label}
                  </Link>
                ))}
                <Suspense fallback={null}>
                  <UserNav mobile />
                </Suspense>
              </div>
            </details>
          </div>
        </header>
        <main className="flex flex-1 flex-col">{children}</main>
        <footer className="border-t">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 sm:grid-cols-[1.5fr_1fr_1fr]">
            <div className="space-y-3">
              <BrandLink />
              <p className="text-muted-foreground max-w-xs text-sm">
                An educational startup simulation. Not legal, financial or investment advice.
              </p>
            </div>
            <div className="space-y-3">
              <div className="label-mono">Product</div>
              <div className="text-muted-foreground flex flex-col gap-2 text-sm">
                <Link href="/#how" className="hover:text-foreground">How it works</Link>
                <Link href="/demo" className="hover:text-foreground">Investor demo</Link>
                <Link href="/login" className="hover:text-foreground">Start a venture</Link>
              </div>
            </div>
            <div className="space-y-3">
              <div className="label-mono">Company</div>
              <div className="text-muted-foreground flex flex-col gap-2 text-sm">
                <Link href="/#investors" className="hover:text-foreground">For investors</Link>
                <Link href="/#who" className="hover:text-foreground">Who it is for</Link>
              </div>
            </div>
          </div>
          <div className="text-muted-foreground mx-auto max-w-6xl px-5 pb-8 text-xs">© 2026 Keystone Launch Lab</div>
        </footer>
      </body>
    </html>
  );
}
