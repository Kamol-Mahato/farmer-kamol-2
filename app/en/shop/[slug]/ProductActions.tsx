"use client";
import { siteConfig } from "@/lib/siteConfig";
import ProductButtons from "@/app/components/ProductButtons";
import { useState } from "react";
import { getSavePercent } from "@/lib/pricing";
import { buildSizeChoices, type PublicSize } from "@/lib/sizeChoices";
import SizeChips from "@/app/components/SizeChips";

type Product = {
  id: number;
  name: string;
  nameEn?: string | null;
  pricePerUnit: number;
  unit: string;
  stockQty: number;
  priceType: "FIXED" | "NEGOTIABLE";
  basePrice?: number;
  baseDiscountPrice?: number | null;
  sizes?: PublicSize[];
  videoUrl?: string | null;
};

// ✅ same toast logic as ProductCard, English version
function showCartToast(name: string) {
  const existing = document.getElementById("cart-toast");
  if (existing) existing.remove();
  const toast = document.createElement("div");
  toast.id = "cart-toast";
  toast.innerHTML = `
    <div style="display:flex;align-items:center;gap:10px;">
      <span style="font-size:22px;">🛒</span>
      <div>
        <div style="font-weight:700;font-size:14px;">${name}</div>
        <div style="font-size:12px;opacity:0.85;">Added to cart!</div>
      </div>
      <span style="font-size:20px;margin-left:4px;">✅</span>
    </div>
  `;
  toast.style.cssText = `
    position: fixed;
    top: 80px;
    right: 16px;
    z-index: 9999;
    background:rgb(21, 23, 2);
    color: white;
    padding: 14px 18px;
    border-radius: 14px;
    box-shadow: 0 8px 32px rgba(0,0,0,0.18);
    font-family: inherit;
    min-width: 220px;
    max-width: 300px;
    transform: translateX(120%);
    transition: transform 0.3s cubic-bezier(.22,1,.36,1);
    border: 2px solid #22c55e;
  `;
  document.body.appendChild(toast);
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      toast.style.transform = "translateX(0)";
    });
  });
  setTimeout(() => {
    toast.style.transform = "translateX(120%)";
    setTimeout(() => toast.remove(), 350);
  }, 2500);
}

function buildWhatsAppLink(productName: string) {
  const phone = siteConfig.contact.whatsapp;
  const message = `I would like to buy "${productName}"`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export default function ProductActions({
  product,
  mainImage,
  children,
}: {
  product: Product;
  mainImage: string;
  children?: React.ReactNode;
}) {
  const [added, setAdded] = useState(false);
  const choices = buildSizeChoices(
    {
      unit: product.unit,
      pricePerUnit: product.basePrice ?? product.pricePerUnit,
      discountPrice: product.baseDiscountPrice ?? null,
      stockQty: product.stockQty,
      sizes: product.sizes,
    },
    "en",
  );
  const hasSizes = choices.length > 1;
  const [selIdx, setSelIdx] = useState(() => {
    const i = choices.findIndex((c) => !c.outOfStock);
    return i < 0 ? 0 : i;
  });
  const choice = choices[Math.min(selIdx, choices.length - 1)];
  const isOutOfStock = choice.outOfStock;
  const savePercent = getSavePercent(choice.price, choice.discountPrice);
  const shownPrice =
    savePercent !== null ? (choice.discountPrice as number) : choice.price;
  const displayName = product.nameEn || product.name;

  function handleAddToCart() {
    const cart = JSON.parse(localStorage.getItem("farmer_kamol_cart") || "[]");
    const existing = cart.find(
      (i: { id: number; sizeId?: number | null }) =>
        i.id === product.id && (i.sizeId ?? null) === choice.sizeId,
    );
    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        price: shownPrice,
        unit: choice.sizeId ? choice.label : product.unit,
        sizeId: choice.sizeId,
        sizeLabel: choice.sizeId ? choice.label : null,
        image: mainImage,
        quantity: 1,
      });
    }
    localStorage.setItem("farmer_kamol_cart", JSON.stringify(cart));
    window.dispatchEvent(new CustomEvent("cartUpdated"));
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
    showCartToast(displayName);
  }

  const orderHref = `/en/order?productId=${product.id}${choice.sizeId ? `&sizeId=${choice.sizeId}` : ""}`;

  return (
    <div>
      {hasSizes && product.priceType !== "NEGOTIABLE" && (
        <>
          <div className="mb-4 flex items-baseline gap-2 flex-wrap">
            <span className="text-3xl font-extrabold text-black">
              ৳ {shownPrice}
            </span>
            <span className="text-sm text-gray-500">/ {choice.label}</span>
            {savePercent !== null && (
              <>
                <span className="text-lg text-gray-500 line-through">
                  ৳ {choice.price}
                </span>
                <span className="bg-red-600 text-white text-xs font-bold px-2 py-1 rounded-full">
                  {savePercent}% Save
                </span>
              </>
            )}
          </div>
          <div className="mb-5">
            <p className="text-sm font-semibold text-gray-700 mb-2">
              Choose pack size:
            </p>
            <SizeChips
              choices={choices}
              selected={selIdx}
              onSelect={setSelIdx}
              ariaLabel="Pack size"
            />
          </div>
          </>
      )}
      <ProductButtons
        locale="en"
        isNegotiable={product.priceType === "NEGOTIABLE"}
        whatsappHref={buildWhatsAppLink(displayName)}
        orderHref={orderHref}
        isOutOfStock={isOutOfStock}
        added={added}
        onAddToCart={handleAddToCart}
        sizeLabel={choice.label}
        price={shownPrice}
        videoHref={product.videoUrl}
      >
        {children}
      </ProductButtons>
    </div>
  );
}
