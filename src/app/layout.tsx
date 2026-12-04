import type { Metadata } from "next";
import { ProntuarioProvider } from "@/lib/prontuario-store";
import "./globals.css";

export const metadata: Metadata = {
  title: "Prontuário Diário MVP — Gestão e Evolução de Casa de Repouso",
  description:
    "Sistema de prontuário diário, rotina assistencial e rastreabilidade para casas de repouso em modo vitrine autossuficiente.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen antialiased">
        <ProntuarioProvider>{children}</ProntuarioProvider>
      </body>
    </html>
  );
}
