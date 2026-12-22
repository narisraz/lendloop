import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import type { ReactNode } from "react";
import { Providers } from "@/components/Providers";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "LendLoop", template: "%s | LendLoop" },
  description: "Borrow what you need. Lend what you don’t.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className={archivo.className}>
        <ClerkProvider
          signInUrl="/sign-in"
          signInFallbackRedirectUrl="/tools"
          signUpFallbackRedirectUrl="/tools"
          afterSignOutUrl="/"
          appearance={{
            variables: {
              colorPrimary: "#12332d",
              colorForeground: "#12332d",
              colorMutedForeground: "#48655f",
              colorDanger: "#b3301f",
              borderRadius: "4px",
            },
          }}
        >
          <Providers>{children}</Providers>
        </ClerkProvider>
      </body>
    </html>
  );
}
