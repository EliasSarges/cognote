import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginFromUrl, LoginScreen } from "@/components/login/login-screen";

export const metadata: Metadata = {
  title: "Entrar · Cognote",
};

/** Outside the (app) group: no sidebar and nothing that needs a session. */
export default function LoginPage() {
  return (
    // ?next= is only known at runtime; until then the same form, which returns to the start.
    <Suspense fallback={<LoginScreen next={null} />}>
      <LoginFromUrl />
    </Suspense>
  );
}
