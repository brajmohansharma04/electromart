import React, { Suspense } from "react";
import Container from "@/components/common/Container";
import Breadcrumbs from "@/components/common/Breadcrumbs";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";
import { Loader2 } from "lucide-react";

export const metadata = {
  title: "Set New Password – ElectroMart Security",
  description: "Securely reset and update your ElectroMart account password.",
};

export default function ResetPasswordPage() {
  return (
    <div className="py-8 sm:py-12 bg-warm-ivory/30 min-h-[70vh] flex flex-col justify-center">
      <Container>
        <div className="mb-6 max-w-md mx-auto">
          <Breadcrumbs
            items={[
              { label: "Account Login", href: "/login" },
              { label: "Forgot Password", href: "/forgot-password" },
              { label: "Reset Password" },
            ]}
          />
        </div>

        <Suspense
          fallback={
            <div className="mx-auto w-full max-w-md rounded-3xl bg-white border border-natural-beige p-8 text-center text-xs text-coffee-brown/70 shadow-sm">
              <Loader2 className="h-6 w-6 animate-spin mx-auto text-olive-green mb-2" />
              <p className="font-semibold">Loading password reset session...</p>
            </div>
          }
        >
          <ResetPasswordForm />
        </Suspense>
      </Container>
    </div>
  );
}
