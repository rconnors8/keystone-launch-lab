import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getUser } from "@/lib/supabase/server";
import { LoginForm } from "./login-form";

async function LoginPageContent(props: PageProps<"/login">) {
  const { next, error } = await props.searchParams;
  if (await getUser()) redirect(typeof next === "string" ? next : "/ventures");
  return (
    <div className="mx-auto flex w-full max-w-sm flex-1 items-center px-4 py-16">
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Sign in</CardTitle>
          <CardDescription>We will email you a link. No password needed.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {error && <p className="text-destructive text-sm">That link did not work. Request a new one.</p>}
          <LoginForm next={typeof next === "string" ? next : undefined} />
        </CardContent>
      </Card>
    </div>
  );
}

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <LoginPageContent {...props} />
    </Suspense>
  );
}
