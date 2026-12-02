type WithCategory = {
  category: {
    id: number;
    name: string;
    nameEn: string | null;
    displayOrder: number;
    bannerImages: string[];
    bannerText: string | null;
    bannerTextEn: string | null;
    bannerLink: string | null;
  } | null;
};

export type ShopBanner = { images: string[]; text: string; link: string };

export type ShopGroup<T> = {
  id: string;
  title: string;
  banner: ShopBanner;
  products: T[];
};

// পণ্যগুলোকে ক্যাটাগরি অনুযায়ী ভাগ করে; ক্রম = admin-এর displayOrder
// ক্যাটাগরিহীন পণ্য সবার শেষে "অন্যান্য" এ যায়
export function groupProductsByCategory<T extends WithCategory>(
  products: T[],
  locale: "bn" | "en" = "bn"
): ShopGroup<T>[] {
  const isEn = locale === "en";
  const map = new Map<
    string,
    { order: number; title: string; banner: ShopBanner; products: T[] }
  >();

  for (const p of products) {
    const c = p.category;
    const key = c ? `cat-${c.id}` : "cat-other";
    let g = map.get(key);
    if (!g) {
      const link = c?.bannerLink || "";
      g = {
        order: c ? c.displayOrder : 1_000_000,
        title: c
          ? isEn
            ? c.nameEn || c.name
            : c.name
          : isEn
          ? "Others"
          : "অন্যান্য",
        banner: {
          images: c?.bannerImages ?? [],
          text: (isEn ? c?.bannerTextEn : c?.bannerText) || "",
          // ইংরেজি পেজে ভেতরের লিংকের আগে /en বসবে
          link:
            isEn && link.startsWith("/") && !link.startsWith("/en")
              ? `/en${link}`
              : link,
        },
        products: [],
      };
      map.set(key, g);
    }
    g.products.push(p);
  }

  return Array.from(map.entries())
    .sort((a, b) => a[1].order - b[1].order)
    .map(([id, g]) => ({
      id,
      title: g.title,
      banner: g.banner,
      products: g.products,
    }));
}

// admin API-র জন্য: ব্যানারের ইনপুট পরিষ্কার করে (সর্বোচ্চ ৩ ছবি, শুধু https ছবি, লিংক শুধু ভেতরের "/..." )
export function cleanBannerInput(body: {
  bannerImages?: unknown;
  bannerText?: unknown;
  bannerTextEn?: unknown;
  bannerLink?: unknown;
}) {
  const images = Array.isArray(body.bannerImages)
    ? body.bannerImages
        .filter((u): u is string => typeof u === "string" && u.startsWith("https://"))
        .slice(0, 3)
    : [];
  const text = (v: unknown) =>
    typeof v === "string" && v.trim() ? v.trim().slice(0, 200) : null;
  const link =
    typeof body.bannerLink === "string" && body.bannerLink.trim().startsWith("/")
      ? body.bannerLink.trim()
      : null;
  return {
    bannerImages: images,
    bannerText: text(body.bannerText),
    bannerTextEn: text(body.bannerTextEn),
    bannerLink: link,
  };
}