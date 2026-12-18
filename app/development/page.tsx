import type { Metadata } from "next";
import DevelopmentContent from "./DevelopmentContent";
import { siteConfig } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: {
    absolute:
      "কৃষি ও খামারের ওয়েবসাইট তৈরি | Agro Website Development | Kamol Kumar Mahato",
  },
  description:
    "কৃষি, খামার ও অর্গানিক ফুড ব্যবসার ওয়েবসাইট তৈরি: ল্যান্ডিং পেজ ও ই-কমার্স। কৃষক ও ডেভেলপার কমল কুমার মাহাতো।",
  keywords: ["কৃষি ওয়েবসাইট তৈরি", "খামারের ওয়েবসাইট", "agriculture website development Bangladesh", "agro ecommerce website", "farm website design", "krishi website banate chai"],
  alternates: {
    canonical: "/development",
    languages: { bn: "/development", en: "/en/development" },
  },
  robots: { index: true, follow: true },
};

export default function DevelopmentPage() {
  return (
    <DevelopmentContent
      whatsapp={siteConfig.contact.whatsapp}
      phone={siteConfig.contact.phone}
      phoneDisplay={siteConfig.contact.phoneDisplay}
    />
  );
}
