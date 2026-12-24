import React from "react";
import Container from "@/components/common/Container";
import Breadcrumbs from "@/components/common/Breadcrumbs";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";

export const metadata = {
  title: "Forgot Password – ElectroMart Security",
  description: "Reset your ElectroMart account password with secure Gmail OTP verification.",
};

export default function ForgotPasswordPage() {
  return (
    <div className="py-8 sm:py-12 bg-warm-ivory/30 min-h-[70vh] flex flex-col justify-center">
      <Container>
        <div className="mb-6 max-w-md mx-auto">
          <Breadcrumbs
            items={[
              { label: "Account Login", href: "/login" },
              { label: "Forgot Password" },
            ]}
          />
        </div>

        <ForgotPasswordForm />
      </Container>
    </div>
  );
}
