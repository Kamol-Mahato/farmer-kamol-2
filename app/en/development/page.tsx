import type { Metadata } from "next";
import DevelopmentContent from "./DevelopmentContent";
import { siteConfig } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: {
    absolute:
      "Website Development — Landing Page & Ecommerce | Kamol Kumar Mahato",
  },
  description:
    "Professional landing page and full ecommerce website development. Packages, features and pricing at a glance.",
  alternates: {
    canonical: "/en/development",
    languages: {
      bn: "/development",
      en: "/en/development",
    },
  },
  robots: { index: true, follow: true },
};

export default function DevelopmentPageEn() {
  return (
    <DevelopmentContent
      whatsapp={siteConfig.contact.whatsapp}
      phone={siteConfig.contact.phone}
      phoneDisplay={siteConfig.contact.phoneDisplay}
    />
  );
}