import type { Metadata } from "next";
import { Questrial } from "next/font/google";
import "./globals.css";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";

const questrial = Questrial({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-questrial",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Rasekh",
  description: "Crack the Code. Break the Bias.",
  icons: {
    icon: "/images/Logo.png",
  },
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
        <ServiceWorkerRegister /> {/* ← add this */}
        {children}
      </body>
    </html>
  );
}