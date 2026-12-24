import React from "react";
import AdminLoginForm from "@/components/admin/AdminLoginForm";

export const metadata = {
  title: "Administrator Sign In – ElectroMart Operations",
  description: "Restricted administrative portal for managing inventory, orders, and sales analytics.",
};

export default function AdminLoginPage() {
  return <AdminLoginForm />;
}
