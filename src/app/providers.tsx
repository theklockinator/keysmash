"use client";

import { ThemeProvider } from "@/lib/themes/provider";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ToastContainer } from "@/components/ui/Toast";

export function ClientProviders({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-6 py-8">
        {children}
      </main>
      <Footer />
      <ToastContainer />
    </ThemeProvider>
  );
}
