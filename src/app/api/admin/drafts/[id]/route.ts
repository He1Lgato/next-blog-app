import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/requireAdmin";

type RouteParams = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, routeParams: RouteParams) {
  const authError = await requireAdmin(request);
  if (authError) return authError;

  try {
    const { id } = await routeParams.params;
    const draft = await prisma.draft.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        title: true,
        content: true,
        coverImageURL: true,
        coverImageKey: true,
        categories: {
          select: {
            category: {
              select: { id: true, name: true },
            },
          },
        },
      },
    });

    if (!draft) {
      return NextResponse.json(
        { error: "指定された下書きが見つかりません" },
        { status: 404 },
      );
    }

    const { categories, ...draftData } = draft;
    return NextResponse.json({
      ...draftData,
      categories: categories.map(({ category }) => category),
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "下書きの取得に失敗しました" },
      { status: 500 },
    );
  }
}
