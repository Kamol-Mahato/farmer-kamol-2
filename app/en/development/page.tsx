import type { Metadata } from "next";
import DevelopmentContent from "./DevelopmentContent";
import { siteConfig } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: {
    absolute:
      "Agriculture & Farm Website Development in Bangladesh | Kamol Kumar Mahato",
  },
  description:
    "Agriculture, farm and organic food website development in Bangladesh: landing pages and ecommerce sites by Kamol Kumar Mahato, farmer and developer.",
  keywords: ["কৃষি ওয়েবসাইট তৈরি", "খামারের ওয়েবসাইট", "agriculture website development Bangladesh", "agro ecommerce website", "farm website design", "krishi website banate chai"],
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