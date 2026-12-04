import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Prontuário Diário MVP — Modo Vitrine",
  description:
    "Sistema de prontuário diário e acompanhamento de residentes em modo vitrine autossuficiente.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
