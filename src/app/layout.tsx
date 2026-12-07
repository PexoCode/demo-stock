import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const grotesk = Space_Grotesk({ variable: "--font-grotesk", subsets: ["latin"], weight: ["500", "700"] });
const mono = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: {
    default: "Stock y pedidos · Demo de Pexo",
    template: "%s · Demo de Pexo",
  },
  description:
    "Proyecto demo de Pexo: sistema de stock y pedidos para una distribuidora, con datos ficticios. Catálogo con alertas de faltantes, pedidos por estado, panel de ventas y exportación a Excel.",
  metadataBase: new URL("https://demo.pexouy.com"),
  openGraph: {
    title: "Sistema de stock y pedidos · Demo de Pexo",
    description: "Probalo con los usuarios de prueba. Datos ficticios.",
    locale: "es_UY",
    type: "website",
  },
  robots: { index: false, follow: true },
};

export const viewport: Viewport = { themeColor: "#14162B" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-UY" className={`${inter.variable} ${grotesk.variable} ${mono.variable} h-full`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
