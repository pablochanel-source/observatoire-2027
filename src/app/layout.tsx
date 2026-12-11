import type { Metadata } from "next";
import { Archivo, Inter } from "next/font/google";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  weight: ["500", "700", "800"],
});

export const metadata: Metadata = {
  title: "Observatoire Électoral 2027",
  description: "Veille sourcée sur les élections : sondages, parrainages, agenda et liens officiels pour voter.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // suppressHydrationWarning : data-theme est posé par THEME_INIT_SCRIPT avant l'hydratation (choix mémorisé).
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className={`${inter.variable} ${archivo.variable} font-sans antialiased`}>
        {children}
      </body>
    </html>
  );
}
