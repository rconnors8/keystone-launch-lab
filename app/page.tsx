import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { getUser } from "@/lib/supabase/server";

async function StartButton() {
  const user = await getUser();
  return (
    <Button asChild size="lg">
      <Link href={user ? "/ventures" : "/login"}>{user ? "Go to my ventures" : "Start your venture"}</Link>
    </Button>
  );
}

export default function Home() {
  return (
    <section className="mx-auto flex max-w-3xl flex-1 flex-col items-center justify-center gap-6 px-4 py-24 text-center">
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Turn your idea into a pitch ready company.</h1>
      <p className="text-muted-foreground max-w-xl text-lg">
        Run a realistic startup simulation. Research real competitors, make the hard calls, and leave with a
        business plan, a pitch deck, a financial model and finished ads.
      </p>
      <Suspense
        fallback={
          <Button size="lg" disabled>
            Start your venture
          </Button>
        }
      >
        <StartButton />
      </Suspense>
    </section>
  );
}
