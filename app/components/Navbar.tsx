"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import AnnouncementBar from "./AnnouncementBar";
import FlagRibbonBackground from "./FlagRibbonBackground";
import { useRouter, usePathname } from "next/navigation";
import NewOrderNotifier from "../admin/components/NewOrderNotifier";
import { useMobileMenu } from "./MobileMenuContext";
import { getLocaleFromPath, localizeHref, switchLocalePath } from "@/lib/i18n";
import { siteConfig } from "@/lib/siteConfig";
import GlobalSearch from "./GlobalSearch";
import { STATIC_MENUS } from "@/lib/navMenus";
import {
  House,
  ShoppingBag,
  Newspaper,
  CirclePlay,
  Info,
  Phone,
  Sprout,
  TrendingUp,
  Leaf,
  Box,
  Droplet,
  Droplets,
  Bird,
  ChevronDown,
  ChevronRight,
  X,
  Truck,
  type LucideIcon,
} from "lucide-react";

type Menu = {
  id: number;
  title: string;
  titleEn?: string | null;
  url: string;
  subMenus: Menu[];
};

const uiDict = {
  bn: {
    search: "Search করুন.",
    myAccount: "আমার অ্যাকাউন্ট",
    logout: "লগআউট",
    login: "লগইন করুন",
    register: "নতুন অ্যাকাউন্ট খুলুন",
    langSwitch: "English",
    tagline: "খামার থেকে আপনার দরজায়",
    track: "অর্ডার ট্র্যাক",
  },
  en: {
    search: "Search...",
    myAccount: "My Account",
    logout: "Logout",
    login: "Login",
    register: "Create Account",
    langSwitch: "বাংলা",
    tagline: "From Our Farm To Your Door",
    track: "Track Order",
  },
};

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const locale = getLocaleFromPath(pathname);
  const t = uiDict[locale];
  const href = (path: string) => localizeHref(path, locale);

  // ভাষা বদলের সময় বর্তমান query সাথে নেওয়া (useSearchParams ছাড়া, যাতে পেজ স্ট্যাটিক থাকে)
  const goSwitchLang = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    router.push(
      switchLocalePath(
        pathname,
        locale === "bn" ? "en" : "bn",
        window.location.search.replace(/^\?/, ""),
      ),
    );
  };

  const [user, setUser] = useState<{
    name: string;
    role: string;
    avatarUrl?: string | null;
  } | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<number | null>(null);
  const [openSubMenu, setOpenSubMenu] = useState<number | null>(null);
  const [mobileOpenMenus, setMobileOpenMenus] = useState<number[]>([]);
  const isShopMenu = (m: Menu) => /^\/(en\/)?shop\/?$/.test(m.url);
  const toggleMobileMenu = (id: number) =>
    setMobileOpenMenus((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
    const { mobileOpen, openSidebar, closeSidebar, closeSidebarForNav } =
    useMobileMenu();

  // মোবাইল ড্রয়ারের হেল্পার: বর্তমান পেজ চেনা + আইকন বাছাই
  const stripLocale = (p: string) =>
    p.replace(/^\/en(?=\/|$)/, "").replace(/\/+$/, "") || "/";
  const isActiveUrl = (url: string) => {
    const cur = stripLocale(pathname || "/");
    const raw = url.split("?")[0].split("#")[0];
    if (!raw) return false;
    const u = stripLocale(raw);
    if (u === "/") return cur === "/";
    return cur === u || cur.startsWith(u + "/");
  };
  const menuKey = (m: Menu) =>
    `${m.url} ${m.title} ${m.titleEn ?? ""}`.toLowerCase();
  const menuIcon = (m: Menu): LucideIcon => {
    const k = menuKey(m);
    if (/shop|শপ/.test(k)) return ShoppingBag;
    if (/blog|ব্লগ/.test(k)) return Newspaper;
    if (/media|মিডিয়া/.test(k)) return CirclePlay;
    if (/about|সম্পর্কে/.test(k)) return Info;
    if (/contact|যোগাযোগ/.test(k)) return Phone;
    if (/banglar|ফসল/.test(k)) return Sprout;
    if (/invest|বিনিয়োগ|ইনভেস্ট/.test(k)) return TrendingUp;
    return Leaf;
  };
  const categoryIcon = (m: Menu): LucideIcon => {
    const k = menuKey(m);
    if (/গুড|gur|jagg/.test(k)) return Box;
    if (/মধু|honey/.test(k)) return Droplet;
    if (/ঘী|ঘি|ghee/.test(k)) return Droplets;
    if (/তেল|oil/.test(k)) return Droplets;
    if (/হাঁস|মুরগি|poultry|duck|chick/.test(k)) return Bird;
    return Leaf;
  };
  const rowClass = (active: boolean) =>
    `flex items-center gap-3 mx-2.5 px-2.5 py-2 rounded-xl text-[16px] font-bold transition ${
      active
        ? "bg-green-100 border-l-4 border-green-800 text-green-900"
        : "text-gray-900 active:bg-green-50"
    }`;
  const iconClass = (active: boolean) =>
    `w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0 ${
      active ? "bg-green-800 text-white" : "bg-green-100 text-green-800"
    }`;
  const [cartCount, setCartCount] = useState<number>(0);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [authMenuOpen, setAuthMenuOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  useEffect(() => {
    if (!mobileOpen) setConfirmLogout(false);
  }, [mobileOpen]);

  const authRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  function translateTitle(menu: Menu): string {
    if (locale === "bn") return menu.title;
    return menu.titleEn || menu.title;
  }

  function localizeMenus(items: Menu[]): Menu[] {
    return items.map((m) => ({
      ...m,
      url: localizeHref(m.url, locale),
      subMenus: m.subMenus ? localizeMenus(m.subMenus) : [],
    }));
  }
  // মেনু সরাসরি কোড থেকে — প্রথম HTML-এই থাকে, কোনো API কল নেই
  const menus = localizeMenus(STATIC_MENUS);

  const checkUser = () => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const parsed = JSON.parse(storedUser);
      setUser(parsed);
      if (parsed.avatarUrl) setAvatarUrl(parsed.avatarUrl);
    } else {
      setUser(null);
      setAvatarUrl(null);
    }
  };
  const checkCart = () => {
    const savedCart = localStorage.getItem("farmer_kamol_cart");
    if (savedCart) {
      try {
        const cartItems = JSON.parse(savedCart);
        const total = cartItems.reduce(
          (sum: number, item: any) => sum + (item.quantity || 1),
          0,
        );
        setCartCount(total);
      } catch {
        setCartCount(0);
      }
    } else {
      setCartCount(0);
    }
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (authRef.current && !authRef.current.contains(event.target as Node)) {
        setAuthMenuOpen(false);
      }
      if (userRef.current && !userRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    // প্রথম পেইন্টের পর নন-ক্রিটিক্যাল কাজ চালানো — TBT কমায়
    const run = () => {
      checkUser();
      checkCart();

      const stored = localStorage.getItem("user");
      if (stored) {
        fetch("/api/profile/avatar")
          .then((r) => r.json())
          .then((data) => {
            if (data?.avatarUrl) {
              setAvatarUrl(data.avatarUrl);
              try {
                const u = JSON.parse(localStorage.getItem("user") || "{}");
                u.avatarUrl = data.avatarUrl;
                localStorage.setItem("user", JSON.stringify(u));
              } catch {}
            }
          })
          .catch(() => {});
      }
    };

    // requestIdleCallback সাপোর্ট না থাকলে ছোট ডিলে
    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      const id = (window as any).requestIdleCallback(run, { timeout: 1800 });
      return () => (window as any).cancelIdleCallback?.(id);
    } else {
      const t = setTimeout(run, 300);
      return () => clearTimeout(t);
    }
  }, [locale]);

  useEffect(() => {
    window.addEventListener("storage", checkUser);
    window.addEventListener("storage", checkCart);
    window.addEventListener("cartUpdated", checkCart);
    window.addEventListener("avatarUpdated", checkUser);

    return () => {
      window.removeEventListener("storage", checkUser);
      window.removeEventListener("storage", checkCart);
      window.removeEventListener("cartUpdated", checkCart);
      window.removeEventListener("avatarUpdated", checkUser);
    };
  }, []);

  function handleLogout() {
    localStorage.removeItem("user");
    setUser(null);
    setUserMenuOpen(false);
    router.push(href("/login"));
  }
  return (
    <>
      <AnnouncementBar />
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-[70] lg:hidden"
          onClick={() => closeSidebar()}
        />
      )}
      <div
        className={`fixed top-0 left-0 h-auto max-h-[85vh] overflow-y-auto w-72 max-w-[85vw] bg-[#faf6ea] shadow-2xl rounded-br-2xl z-[80] transform transition-transform duration-300 lg:hidden ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center justify-between p-3 bg-green-800 rounded-br-[22px]">
          <Link
            href={href("/")}
            className="flex items-center gap-2"
            onClick={() => closeSidebarForNav()}
          >
            <Image
              src={siteConfig.domain.logo}
              alt={siteConfig.brand.name}
              width={44}
              height={44}
              priority
              className="w-11 h-11 rounded-full object-cover border-2 border-green-400 shrink-0"
            />
            <div className="flex flex-col leading-tight">
              <span className="text-white font-bold text-sm whitespace-nowrap">
                Farmer Kamol
              </span>
              <span className="text-yellow-200 text-[10px] font-bold whitespace-nowrap">
                {t.tagline}
              </span>
            </div>
          </Link>
          <button
            onClick={() => closeSidebar()}
            aria-label={locale === "bn" ? "বন্ধ করুন" : "Close"}
            className="w-8 h-8 rounded-full bg-white/20 text-white flex items-center justify-center shrink-0"
          >
            <X size={18} />
          </button>
        </div>
        <div className="py-2 flex flex-col">
          <Link
            href={href("/")}
            onClick={() => closeSidebarForNav()}
            className={rowClass(isActiveUrl(href("/")))}
          >
            <span className={iconClass(isActiveUrl(href("/")))}>
              <House size={18} />
            </span>
            <span className="flex-1">{locale === "bn" ? "হোম" : "Home"}</span>
          </Link>

          {menus.map((menu) => {
            const Icon = menuIcon(menu);
            const hasSub = menu.subMenus.length > 0;
            const shop = isShopMenu(menu);
            const expanded = shop || mobileOpenMenus.includes(menu.id);
            const active =
              (shop || !hasSub ? isActiveUrl(menu.url) : false) ||
              menu.subMenus.some((sub) => isActiveUrl(sub.url));
            return (
              <div key={menu.id}>
                <Link
                  href={menu.url}
                  aria-expanded={hasSub && !shop ? expanded : undefined}
                  onClick={(e) => {
                    if (!shop && hasSub) {
                      e.preventDefault();
                      toggleMobileMenu(menu.id);
                    } else {
                      closeSidebarForNav();
                    }
                  }}
                  className={rowClass(active)}
                >
                  <span className={iconClass(active)}>
                    <Icon size={18} />
                  </span>
                  <span className="flex-1">{translateTitle(menu)}</span>
                  {hasSub &&
                    (shop ? (
                      <ChevronDown size={18} className="text-gray-700" />
                    ) : (
                      <ChevronRight
                        size={16}
                        className={`text-gray-700 transition-transform duration-300 ${
                          expanded ? "rotate-90" : ""
                        }`}
                      />
                    ))}
                </Link>
                {hasSub && (
                  <div
                    className={`grid transition-[grid-template-rows] duration-300 ${
                      expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                    }`}
                  >
                    <div className="min-h-0 overflow-hidden" inert={!expanded}>
                      {shop ? (
                        <div className="flex flex-wrap gap-2 ml-[46px] mr-2.5 mt-1.5 mb-2.5 pl-2.5 border-l-2 border-green-200">
                          {menu.subMenus.map((sub) => {
                            const SubIcon = categoryIcon(sub);
                            return (
                              <Link
                                key={sub.id}
                                href={sub.url}
                                onClick={() => closeSidebarForNav()}
                                className={`flex items-center gap-2 px-3.5 py-2 rounded-full border text-[15px] font-bold leading-snug transition ${
                                  isActiveUrl(sub.url)
                                    ? "bg-green-800 border-green-800 text-white"
                                    : "bg-white border-green-600 text-green-900 active:bg-green-50"
                                }`}
                              >
                                <SubIcon size={17} />
                                {translateTitle(sub)}
                              </Link>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="flex flex-col ml-[52px] mr-3 mt-0.5 mb-1.5 pl-2.5 border-l-2 border-green-200">
                          {menu.subMenus.map((sub) => (
                            <Link
                              key={sub.id}
                              href={sub.url}
                              onClick={() => closeSidebarForNav()}
                              className={`py-2 text-[15px] transition ${
                                isActiveUrl(sub.url)
                                  ? "text-green-800 font-bold"
                                  : "text-gray-900 font-bold active:text-green-800"
                              }`}
                            >
                              {translateTitle(sub)}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
                {shop && <div className="h-px bg-[#e7e0c8] mx-4 my-1" />}
              </div>
            );
          })}
        </div>

        {/* লগইন / আমার অ্যাকাউন্ট + লগআউট (নিশ্চিতকরণসহ) */}
        <div className="mx-3 mt-1 mb-2">
          {user ? (
            <>
              <Link
                href={user.role === "ADMIN" ? href("/admin/products") : href("/customer/dashboard")}
                onClick={() => closeSidebarForNav()}
                className="flex items-center justify-center gap-2 rounded-2xl border-2 border-green-700 bg-white py-2.5 text-[16px] font-bold text-gray-900 active:bg-green-50"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><circle cx="12" cy="8" r="4" /><path strokeLinecap="round" d="M4 21c0-4 4-6 8-6s8 2 8 6" /></svg>
                {t.myAccount}
              </Link>
              {confirmLogout ? (
                <div className="mt-2 rounded-2xl border border-[#e7e0c8] bg-white p-3 text-center">
                  <p className="text-sm font-medium text-slate-800">
                    {locale === "bn" ? "আপনি কি লগআউট করতে চান?" : "Do you want to log out?"}
                  </p>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmLogout(false)}
                      className="flex-1 rounded-xl bg-green-700 py-2 text-sm font-medium text-white active:bg-green-800"
                    >
                      {locale === "bn" ? "থাকি" : "Stay"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmLogout(false);
                        closeSidebar();
                        handleLogout();
                      }}
                      className="flex-1 rounded-xl border border-red-300 py-2 text-sm font-medium text-red-700 active:bg-red-50"
                    >
                      {locale === "bn" ? "হ্যাঁ, লগআউট" : "Yes, log out"}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmLogout(true)}
                  className="mt-1 w-full py-1.5 text-sm font-medium text-slate-700 underline underline-offset-2"
                >
                  {t.logout}
                </button>
              )}
            </>
          ) : (
            <Link
              href={href("/login")}
              onClick={() => closeSidebarForNav()}
              className="flex items-center justify-center gap-2 rounded-2xl border-2 border-green-700 bg-white py-2.5 text-[16px] font-bold text-gray-900 active:bg-green-50"
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><circle cx="12" cy="8" r="4" /><path strokeLinecap="round" d="M4 21c0-4 4-6 8-6s8 2 8 6" /></svg>
              {locale === "bn" ? "লগইন / রেজিস্টার" : "Login / Register"}
            </Link>
          )}
        </div>

        <a
          href={`https://wa.me/${siteConfig.contact.whatsapp}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => closeSidebarForNav()}
          className="mx-3 mt-1 mb-3 flex items-center justify-center gap-2 rounded-2xl bg-green-600 py-2.5 text-[15px] font-medium text-white active:bg-green-700"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="white"
            aria-hidden="true"
          >
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
            <path d="M12 0C5.373 0 0 5.373 0 12c0 2.124.558 4.118 1.535 5.845L.057 23.428a.5.5 0 0 0 .609.63l5.703-1.476A11.952 11.952 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.891 0-3.659-.523-5.168-1.432l-.361-.214-3.807.985.999-3.715-.235-.374A9.96 9.96 0 0 1 2 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z" />
          </svg>
          {locale === "bn" ? "হোয়াটসঅ্যাপে অর্ডার" : "Order on WhatsApp"}
        </a>
      </div>

      <nav className="fixed top-8 left-0 w-full bg-green-800 text-white py-1 px-3 md:px-6 shadow-md z-50 transition-all duration-300">
        <FlagRibbonBackground className="opacity-60" />
        <div className="relative z-10 max-w-7xl mx-auto flex justify-between items-center h-8 md:h-9">
          <div className="flex items-center gap-2">
            <button
              className="lg:hidden text-white p-1"
              onClick={openSidebar}
              aria-label="Menu"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 28 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                className="w-7 h-[18px]"
              >
                <path d="M2 3h24M2 9h24M2 15h24" />
              </svg>
            </button>
            <Link href={href("/")} className="flex items-center gap-1.5">
              <Image
                src={siteConfig.domain.logo}
                alt={siteConfig.brand.name}
                width={28}
                height={28}
                priority
                className="w-6 h-6 md:w-7 md:h-7 rounded-full object-cover border border-white/40"
              />
              <div className="flex flex-col leading-none">
                <span className="text-[11px] md:text-xs font-bold text-white whitespace-nowrap drop-shadow-lg">
                  {siteConfig.brand.name}
                </span>
                <span className="text-yellow-200 text-[8px] font-medium whitespace-nowrap">
                  {t.tagline}
                </span>
              </div>
            </Link>
            <Link
              href={href("/")}
              aria-label={locale === "bn" ? "হোম" : "Home"}
              title={locale === "bn" ? "হোম" : "Home"}
              className="flex lg:hidden items-center justify-center text-white hover:text-yellow-400 active:scale-95 transition p-1"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="2.2"
                stroke="currentColor"
                className="w-5 h-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m2.25 12 8.954-8.955a1.126 1.126 0 0 1 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25"
                />
              </svg>
            </Link>
          </div>

          <div className="hidden lg:flex items-center gap-1 text-xs font-medium">
            {menus.map((menu) => (
              <div
                key={menu.id}
                className="relative"
                onMouseEnter={() => setOpenMenu(menu.id)}
                onMouseLeave={() => {
                  setOpenMenu(null);
                  setOpenSubMenu(null);
                }}
              >
                <Link
                  href={menu.url}
                  className="px-2 xl:px-2 xl:px-2.5 py-1 hover:text-yellow-400 transition font-medium rounded-full hover:bg-green-700 text-xs xl:text-sm xl:text-sm"
                >
                  {translateTitle(menu)} {menu.subMenus.length > 0 && "▾"}
                </Link>
                {menu.subMenus.length > 0 && openMenu === menu.id && (
                  <div className="absolute top-full left-0 bg-green-800 rounded-lg shadow-lg min-w-[180px] py-1.5 z-50">
                    {menu.subMenus.map((sub) => (
                      <div
                        key={sub.id}
                        className="relative"
                        onMouseEnter={() => setOpenSubMenu(sub.id)}
                        onMouseLeave={() => setOpenSubMenu(null)}
                      >
                        <Link
                          href={sub.url}
                          className="block px-3.5 py-1.5 text-xs hover:bg-green-700 hover:text-yellow-400 transition"
                        >
                          {translateTitle(sub)} {sub.subMenus.length > 0 && "▸"}
                        </Link>
                        {sub.subMenus.length > 0 && openSubMenu === sub.id && (
                          <div className="absolute left-full top-0 bg-green-800 rounded-lg shadow-lg min-w-[160px] py-1.5 z-50">
                            {sub.subMenus.map((child) => (
                              <Link
                                key={child.id}
                                href={child.url}
                                className="block px-3.5 py-1.5 text-xs hover:bg-green-700 hover:text-yellow-400 transition"
                              >
                                {translateTitle(child)}
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              href={switchLocalePath(
                pathname,
                locale === "bn" ? "en" : "bn",
                "",
              )}
              onClick={goSwitchLang}
              className="flex lg:hidden items-center justify-center px-2 py-0.5 text-[11px] font-semibold text-white border border-white/20 rounded bg-white/10 backdrop-blur-sm active:scale-95 hover:bg-white/20 transition shrink-0"
              aria-label="Language Switch"
              title={t.langSwitch}
            >
              {locale === "bn" ? "English" : "বাংলা"}
            </Link>

            <Link
              href={switchLocalePath(
                pathname,
                locale === "bn" ? "en" : "bn",
                "",
              )}
              onClick={goSwitchLang}
              className="hidden lg:flex items-center bg-green-900 border border-green-700 rounded-lg overflow-hidden h-6 text-[11px] font-bold shrink-0 transition hover:border-yellow-400 group ml-2"
              aria-label="Language Switch"
              title={t.langSwitch}
            >
              <span
                className={`px-1.5 h-full flex items-center justify-center transition-colors ${locale === "bn" ? "bg-yellow-400 text-green-900" : "text-green-300 group-hover:text-white"}`}
              >
                বাং
              </span>
              <span
                className={`px-1.5 h-full flex items-center justify-center transition-colors ${locale === "en" ? "bg-yellow-400 text-green-900" : "text-green-300 group-hover:text-white"}`}
              >
                EN
              </span>
            </Link>

            {user && (user.role === "ADMIN" || user.role === "SUPER_ADMIN") && (
              <NewOrderNotifier />
            )}

            <div className="hidden lg:flex items-center">
              <GlobalSearch variant="navbar" />
            </div>

            {/* PC: অর্ডার ট্র্যাক বাটন (মোবাইলে নিচের বারে আছে) */}
            <Link
              href={href("/track")}
              title={t.track}
              aria-label={t.track}
              className={`hidden lg:flex items-center gap-1 px-2 h-6 rounded-lg border text-[11px] font-bold whitespace-nowrap shrink-0 transition ${
                pathname === href("/track")
                  ? "bg-yellow-400 border-yellow-400 text-green-900"
                  : "bg-green-900 border-green-700 text-white hover:border-yellow-400 hover:text-yellow-400"
              }`}
            >
              <Truck size={13} />
              <span className="hidden xl:inline">{t.track}</span>
            </Link>

            {user ? (
              <div className="relative" ref={userRef}>
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  aria-label="অ্যাকাউন্ট মেনু"
                  className="bg-white text-green-900 hover:bg-yellow-400 transition p-0.5 rounded-full flex items-center justify-center w-7 h-7 overflow-hidden border border-white/30"
                >
                  {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarUrl}
                      alt="Avatar"
                      className="w-full h-full object-cover rounded-full"
                    />
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth="2.5"
                      stroke="currentColor"
                      className="w-3.5 h-3.5"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M17.982 18.725A7.488 7.488 0 0 0 12 15.75a7.488 7.488 0 0 0-5.982 2.975m11.963 0a9 9 0 1 0-11.963 0m11.963 0A8.966 8.966 0 0 1 12 21a8.966 8.966 0 0 1-5.982-2.275M15 9.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                      />
                    </svg>
                  )}
                </button>
                <div
                  className={`absolute right-0 top-full ${userMenuOpen ? "block" : "hidden"} bg-green-800 rounded-lg shadow-lg min-w-[160px] py-1.5 z-50`}
                >
                  <Link
                    href={
                      user.role === "ADMIN"
                        ? href("/admin/products")
                        : href("/customer/dashboard")
                    }
                    onClick={() => setUserMenuOpen(false)}
                    className="block px-3 py-1.5 text-xs hover:bg-green-700 hover:text-yellow-400 transition"
                  >
                    {t.myAccount}
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-3 py-1.5 text-xs text-red-400 hover:bg-green-700 transition"
                  >
                    {t.logout}
                  </button>
                </div>
              </div>
            ) : (
              <div className="relative" ref={authRef}>
                <button
                  onClick={() => setAuthMenuOpen(!authMenuOpen)}
                  aria-label="লগইন মেনু"
                  className="text-white hover:text-yellow-400 transition p-1 rounded-full flex items-center justify-center"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth="2.5"
                    stroke="currentColor"
                    className="w-5 h-5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M17.982 18.725A7.488 7.488 0 0 0 12 15.75a7.488 7.488 0 0 0-5.982 2.975m11.963 0a9 9 0 1 0-11.963 0m11.963 0A8.966 8.966 0 0 1 12 21a8.966 8.966 0 0 1-5.982-2.275M15 9.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                    />
                  </svg>
                </button>
                <div
                  className={`absolute right-0 top-full mt-2 ${authMenuOpen ? "block" : "hidden"} bg-green-800 rounded-xl shadow-lg min-w-[210px] py-2 z-50`}
                >
                  <Link
                    href={href("/login")}
                    onClick={() => setAuthMenuOpen(false)}
                    className="block px-4 py-3 text-sm hover:bg-green-700 hover:text-yellow-400 transition"
                  >
                    🔑 {t.login}
                  </Link>
                  <Link
                    href={href("/register")}
                    aria-label="register"
                    onClick={() => setAuthMenuOpen(false)}
                    className="block px-4 py-3 text-sm border-t border-white/15 hover:bg-green-700 hover:text-yellow-400 transition"
                  >
                    📝 {t.register}
                  </Link>
                </div>
              </div>
            )}

            <Link
              href={href("/cart")}
              aria-label="কার্ট দেখুন"
              className="text-white hover:text-yellow-400 transition p-1 rounded-full flex items-center justify-center"
            >
              <div className="relative flex items-center justify-center">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                  className="w-5 h-5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"
                  />
                </svg>
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[9px] font-extrabold min-w-[15px] h-3.5 px-0.5 rounded-full flex items-center justify-center border border-green-900">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </div>
            </Link>
          </div>
        </div>
      </nav>
    </>
  );
}
