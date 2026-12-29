import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://kenabecha.online";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Kenabecha | All Star Tech Products at Flat 13% Discount",
    template: "%s | Kenabecha",
  },
  description:
    "Shop the complete Star Tech Bangladesh catalog — Laptops, Desktops, PC Components, Monitors, Smartphones, Gaming Gear & Gadgets at an automatic 13% instant discount.",
  keywords: [
    "Kenabecha",
    "Laptop price in Bangladesh",
    "PC components BD",
    "Star Tech products 13% discount",
    "Gaming PC Bangladesh",
    "Monitor price BD",
    "Gadget shop Bangladesh",
  ],
  icons: {
    icon: [
      { url: "/images/brand-icon.png", type: "image/png", sizes: "512x512" },
    ],
    shortcut: [{ url: "/images/brand-icon.png", type: "image/png" }],
    apple: [{ url: "/images/brand-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "Kenabecha | Official Tech Catalog at Flat 13% Off",
    description:
      "11,000+ official Star Tech products — Laptops, PC Components, Monitors & Gadgets at a flat 13% instant discount across Bangladesh.",
    siteName: "Kenabecha",
    type: "website",
    images: [
      {
        url: "/images/brand-icon.png",
        width: 512,
        height: 512,
        alt: "Kenabecha Icon",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Kenabecha",
    url: SITE_URL,
    logo: `${SITE_URL}/images/brand-icon.png`,
    sameAs: ["https://facebook.com/kenabecha", "https://instagram.com/kenabecha"],
  };

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${inter.variable} h-full scroll-smooth`}
    >
      <body className="min-h-full flex flex-col antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <AuthProvider>
          <CartProvider>{children}</CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
