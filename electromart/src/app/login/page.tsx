import React from "react";
import Container from "@/components/common/Container";
import Breadcrumbs from "@/components/common/Breadcrumbs";
import LoginForm from "@/components/auth/LoginForm";

export const metadata = {
  title: "Account Login – ElectroMart",
  description: "Sign in to your ElectroMart demo account to manage orders, wishlist, and profile.",
};

export default function LoginPage() {
  return (
    <div className="py-8 sm:py-12">
      <Container>
        <div className="mb-6">
          <Breadcrumbs items={[{ label: "Account Login" }]} />
        </div>

        <LoginForm />
      </Container>
    </div>
  );
}
