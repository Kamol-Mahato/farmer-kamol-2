import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const menus = await prisma.navigationMenu.findMany({
    where: { parentId: null, isVisible: true },
    orderBy: { displayOrder: "asc" },
    include: {
      subMenus: {
        where: { isVisible: true },
        orderBy: { displayOrder: "asc" },
        include: {
          subMenus: {
            where: { isVisible: true },
            orderBy: { displayOrder: "asc" },
          },
        },
      },
    },
  });
  // শপ মেনুর নিচে ক্যাটাগরি অটো যোগ (শুধু যেগুলোতে চালু পণ্য আছে)
  const cats = await prisma.category.findMany({
    where: { isVisible: true, products: { some: { isActive: true } } },
    orderBy: { displayOrder: "asc" },
    select: { id: true, name: true, nameEn: true },
  });
  const catSubs = cats.map((c, i) => ({
    id: -c.id,
    title: c.name,
    titleEn: c.nameEn,
    url: `/shop#cat-${c.id}`,
    displayOrder: i,
    isVisible: true,
    parentId: null,
    subMenus: [],
  }));
  const result = menus.map((m) =>
    /^\/shop\/?$/.test(m.url)
      ? { ...m, subMenus: [...catSubs, ...m.subMenus] }
      : m,
  );
  return NextResponse.json(result);
}
