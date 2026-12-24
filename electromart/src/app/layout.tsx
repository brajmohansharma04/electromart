import type { Metadata } from "next";
import "./globals.css";
import StoreLayout from "@/components/layout/StoreLayout";
import { ToastProvider } from "@/components/common/Toast";
import { StoreProvider } from "@/providers/StoreProvider";
import { AuthProvider } from "@/providers/AuthProvider";
import { ThemeProvider } from "@/providers/ThemeProvider";

export const metadata: Metadata = {
  title: "ElectroMart – Smart Technology. Better Choices.",
  description:
    "Explore quality new and pre-owned electronics at ElectroMart. Smartphones, laptops, headphones, audio, and accessories with verified quality.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full scroll-smooth" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var saved = localStorage.getItem('electromart_theme');
                  var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
                  var theme = saved || (prefersDark ? 'dark' : 'light');
                  if (theme === 'dark') {
                    document.documentElement.classList.add('dark');
                    document.documentElement.setAttribute('data-theme', 'dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                    document.documentElement.setAttribute('data-theme', 'light');
                  }
                } catch(e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="flex min-h-screen flex-col bg-warm-ivory text-coffee-brown antialiased selection:bg-olive-green selection:text-pure-white">
        <ToastProvider>
          <AuthProvider>
            <ThemeProvider>
              <StoreProvider>
                <StoreLayout>
                  {children}
                </StoreLayout>
              </StoreProvider>
            </ThemeProvider>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
