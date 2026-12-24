import React from "react";
import Container from "@/components/common/Container";
import Breadcrumbs from "@/components/common/Breadcrumbs";
import RegisterForm from "@/components/auth/RegisterForm";

export const metadata = {
  title: "Create an Account – ElectroMart",
  description: "Join ElectroMart to explore new and certified pre-owned electronics with guaranteed inspection.",
};

export default function RegisterPage() {
  return (
    <div className="py-8 sm:py-12">
      <Container>
        <div className="mb-6">
          <Breadcrumbs items={[{ label: "Create Account" }]} />
        </div>

        <RegisterForm />
      </Container>
    </div>
  );
}
