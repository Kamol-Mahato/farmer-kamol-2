// নেভবারের মেনু (সরাসরি কোডে লেখা — ডাটাবেস বা API লাগে না, তাই প্রথম HTML-এই চলে আসে)
// মেনু বদলাতে চাইলে শুধু এই ফাইল এডিট করে ডিপ্লয় করুন।
// ক্রম = ওপর থেকে নিচে যেমন লেখা আছে। titleEn ইংরেজি পেজের জন্য।

export type NavMenu = {
  id: number;
  title: string;
  titleEn?: string | null;
  url: string;
  subMenus: NavMenu[];
};

export const STATIC_MENUS: NavMenu[] = [
  {
    id: 1,
    title: "শপ",
    titleEn: "Shop",
    url: "/shop",
    subMenus: [
      { id: -4, title: "ঘী", titleEn: "Ghee", url: "/shop#cat-4", subMenus: [] },
      { id: -1, title: "প্রাকৃতিক মধু", titleEn: "Natural Honey", url: "/shop#cat-1", subMenus: [] },
      { id: -3, title: "খাঁটি তেল সমূহ", titleEn: "Pure Oils", url: "/shop#cat-3", subMenus: [] },
      { id: -7, title: "খেজুরের গুড়", titleEn: "Khejur Gur", url: "/shop#cat-7", subMenus: [] },
      { id: -5, title: "পোল্ট্রি / হাঁস-মুরগি", titleEn: "Poultry & Eggs", url: "/shop#cat-5", subMenus: [] },
    ],
  },
  {
    id: 2,
    title: "ব্লগ",
    titleEn: "Blog",
    url: "",
    subMenus: [
      { id: 6, title: "খামারের গল্প", titleEn: "Farm Story", url: "/blog?category=খামারের গল্প", subMenus: [] },
      { id: 8, title: "স্বাস্থ্যকর লাইফস্টাইল", titleEn: "Healthy Lifestyle", url: "/blog?category=স্বাস্থ্যকর লাইফস্টাইল", subMenus: [] },
      { id: 11, title: "ফসল চাষ", titleEn: "Crop cultivation", url: "/blog?category=ফসল চাষ", subMenus: [] },
      { id: 10, title: "পাখি পালন", titleEn: "Aviculture", url: "/blog?category=পাখি পালন", subMenus: [] },
      { id: 12, title: "পশুপালন", titleEn: "Animal Husbandry", url: "/blog?category=পশুপালন", subMenus: [] },
    ],
  },
  {
    id: 3,
    title: "মিডিয়া",
    titleEn: "Media",
    url: "",
    subMenus: [
      { id: 13, title: "ভিডিও", titleEn: "Video", url: "/media/video", subMenus: [] },
      { id: 14, title: "ছবি", titleEn: "Image", url: "/media/image", subMenus: [] },
    ],
  },
  { id: 4, title: "আমাদের সম্পর্কে", titleEn: "About Us", url: "/about", subMenus: [] },
  { id: 5, title: "যোগাযোগ", titleEn: "Contact", url: "/contact", subMenus: [] },
  { id: 16, title: "বাংলার ফসল", titleEn: "Banglar Fosol", url: "/banglar-fosol", subMenus: [] },
  {
    id: 17,
    title: "কৃষিতে বিনিয়োগ",
    titleEn: "Agriculture Investment",
    url: "/invest",
    subMenus: [
      { id: 18, title: "কৃষিতে ইনভেস্ট", titleEn: "Agriculture Invest", url: "/invest", subMenus: [] },
      { id: 19, title: "চিনা হাঁস বিনিয়োগ", titleEn: "Chinese Duck Farming", url: "/invest/livestock/china-hash", subMenus: [] },
      { id: 20, title: "গরু পালন বিনিয়োগ", titleEn: "Cattle Rearing", url: "/invest/livestock/goru-palon", subMenus: [] },
      { id: 21, title: "ফসল চাষ বিনিয়োগ", titleEn: "Crop Farming", url: "/invest/crop/fosol-chas", subMenus: [] },
      { id: 22, title: "মাছ চাষ বিনিয়োগ", titleEn: "Fish Farming", url: "/invest/aquaculture/mach-chas", subMenus: [] },
    ],
  },
];
