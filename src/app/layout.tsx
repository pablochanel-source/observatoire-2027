import type { Metadata } from "next";
import localFont from "next/font/local";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

// Polices hébergées dans le projet (fichiers variables latin de Fontsource, licence SIL OFL 1.1 dans src/app/fonts) :
// aucun appel à Google Fonts au build, qui cassait Turbopack quand Google renvoie des URL /l/font?kit=…&skey=…
const inter = localFont({
  src: "./fonts/inter-latin-wght.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
});

const archivo = localFont({
  src: "./fonts/archivo-latin-wght.woff2",
  variable: "--font-archivo",
  weight: "100 900",
  display: "swap",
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
