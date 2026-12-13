import type { Metadata, Viewport } from "next";
import { Questrial } from "next/font/google";
import "./globals.css";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import { SITE_NAME, SITE_TAGLINE, SITE_DESCRIPTION, OG, ogImage } from "@/lib/seo";
import { siteUrl } from "@/lib/utils";

const questrial = Questrial({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-questrial",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: `${SITE_NAME} | ${SITE_TAGLINE}`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  icons: {
    icon: "/images/Logo.png",
    apple: "/images/Logo.png",
  },
  openGraph: {
    siteName: SITE_NAME,
    locale: "en_PK",
    type: "website",
    title: `${SITE_NAME} | ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    images: ogImage(OG.home, "Rasekh: women-only tech education in Pakistan"),
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} | ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    images: [OG.home],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#5a8c2b",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        className={`${questrial.variable} font-sans bg-beige-100 text-chocolate-500`}
      >
        <ServiceWorkerRegister />
        {children}
      </body>
    </html>
  );
}