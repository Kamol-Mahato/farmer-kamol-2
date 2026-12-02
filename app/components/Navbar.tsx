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
  },
  en: {
    search: "Search...",
    myAccount: "My Account",
    logout: "Logout",
    login: "Login",
    register: "Create Account",
    langSwitch: "বাংলা",
    tagline: "From Our Farm To Your Door",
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
  const [menus, setMenus] = useState<Menu[]>([]);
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
  const [cartCount, setCartCount] = useState<number>(0);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [authMenuOpen, setAuthMenuOpen] = useState(false);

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

      fetch("/api/navigation")
        .then((res) => res.json())
        .then((data) => setMenus(localizeMenus(data)))
        .catch(() => {});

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
        className={`fixed top-0 left-0 h-auto max-h-[85vh] overflow-y-auto w-56 bg-green-800 rounded-br-2xl z-[80] transform transition-transform duration-300 lg:hidden ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center justify-between p-3 border-b border-green-700">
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
              className="w-11 h-11 rounded-full object-cover border-2 border-white-400 shrink-0"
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
            className="text-white text-2xl shrink-0"
          >
            ✕
          </button>
        </div>
        <div className="p-3 flex flex-col gap-3">
          <Link
            href={href("/")}
            onClick={() => closeSidebarForNav()}
            className="block px-4 py-1.5 rounded-full bg-green-800 text-white text-sm font-bold hover:bg-yellow-400 hover:text-green-900 transition"
          >
            {locale === "bn" ? "হোম" : "Home"}
          </Link>

          {menus.map((menu) => (
            <div key={menu.id} className="relative">
              <Link
                href={menu.url}
                onClick={(e) => {
                  if (!isShopMenu(menu) && menu.subMenus.length > 0) {
                    e.preventDefault();
                    toggleMobileMenu(menu.id);
                  } else {
                    closeSidebarForNav();
                  }
                }}
                className="block px-4 py-1.5 rounded-full bg-green-800 text-white text-sm font-medium hover:bg-yellow-400 hover:text-green-900 transition"
              >
                {translateTitle(menu)} {menu.subMenus.length > 0 && "▾"}
              </Link>
              {!isShopMenu(menu) && menu.subMenus.length > 0 && (
                <button
                  type="button"
                  onClick={() => toggleMobileMenu(menu.id)}
                  aria-expanded={mobileOpenMenus.includes(menu.id)}
                  aria-label={
                    locale === "bn" ? "সাব-মেনু খুলুন" : "Toggle submenu"
                  }
                  className="absolute right-1 top-0.5 w-7 h-7 flex items-center justify-center rounded-full bg-green-900 text-white text-xs"
                >
                  <span
                    className={`transition-transform ${
                      mobileOpenMenus.includes(menu.id) ? "rotate-180" : ""
                    }`}
                  >
                    ▾
                  </span>
                </button>
              )}
              {menu.subMenus.length > 0 &&
                (isShopMenu(menu) || mobileOpenMenus.includes(menu.id)) && (
                  <div className="ml-4 mt-1.5 flex flex-col gap-1.5">
                    {menu.subMenus.map((sub) => (
                      <Link
                        key={sub.id}
                        href={sub.url}
                        className="block px-3 py-1.5 text-white font-bold text-sm hover:text-yellow-400 transition"
                        onClick={() => closeSidebarForNav()}
                      >
                        ▸ {translateTitle(sub)}
                      </Link>
                    ))}
                  </div>
                )}
            </div>
          ))}
        </div>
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
                  className="px-2.5 py-1 hover:text-yellow-400 transition font-medium rounded-full hover:bg-green-700 text-xs"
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
              {locale === "bn" ? "EN" : "বাং"}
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
