import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { Typographie } from "@/components/Typographie";

export const metadata: Metadata = {
  title: "SupStage — suivi de stage DCG (UE 13)",
  description: "Suivi et pilotage pluriannuel de l'UE 13 du DCG (référentiel session 2027) : équipe pédagogique, étudiants et tuteurs d'entreprise.",
  applicationName: "SupStage",
};

export const viewport: Viewport = { themeColor: "#0f2240" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Manrope:wght@600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>
        <AppShell>{children}</AppShell>
        <Typographie />
      </body>
    </html>
  );
}
