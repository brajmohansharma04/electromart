import React, { Suspense } from "react";
import Container from "@/components/common/Container";
import Breadcrumbs from "@/components/common/Breadcrumbs";
import UnsubscribeView from "@/components/newsletter/UnsubscribeView";
import { Loader2 } from "lucide-react";

export const metadata = {
  title: "Unsubscribe from Newsletter – ElectroMart",
  description: "Manage your ElectroMart promotional email subscription preferences.",
};

export default function UnsubscribePage() {
  return (
    <div className="py-10 sm:py-16 bg-warm-ivory/30 min-h-[70vh] flex flex-col justify-center">
      <Container>
        <div className="mb-6 max-w-md mx-auto">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Newsletter Preferences" },
            ]}
          />
        </div>

        <Suspense
          fallback={
            <div className="mx-auto w-full max-w-md rounded-3xl bg-white border border-natural-beige p-8 text-center text-xs text-coffee-brown/70 shadow-sm">
              <Loader2 className="h-6 w-6 animate-spin mx-auto text-olive-green mb-2" />
              <p className="font-semibold">Loading subscription preferences...</p>
            </div>
          }
        >
          <UnsubscribeView />
        </Suspense>
      </Container>
    </div>
  );
}
