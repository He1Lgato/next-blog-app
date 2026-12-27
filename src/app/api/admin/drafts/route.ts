import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/requireAdmin";

type DraftRequestBody = {
  name: string;
  title: string;
  content: string;
  coverImageURL: string | null;
  coverImageKey: string | null;
  categoryIds: string[];
};

const isDraftRequestBody = (value: unknown): value is DraftRequestBody =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  "name" in value &&
  typeof value.name === "string" &&
  value.name.trim().length > 0 &&
  "title" in value &&
  typeof value.title === "string" &&
  "content" in value &&
  typeof value.content === "string" &&
  "coverImageURL" in value &&
  (typeof value.coverImageURL === "string" || value.coverImageURL === null) &&
  "coverImageKey" in value &&
  (typeof value.coverImageKey === "string" || value.coverImageKey === null) &&
  "categoryIds" in value &&
  Array.isArray(value.categoryIds) &&
  value.categoryIds.every((categoryId) => typeof categoryId === "string");

export async function GET(request: Request) {
  const authError = await requireAdmin(request);
  if (authError) return authError;

  try {
    const drafts = await prisma.draft.findMany({
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        name: true,
      },
    });

    return NextResponse.json(drafts);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "下書きの一覧の取得に失敗しました" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const authError = await requireAdmin(request);
  if (authError) return authError;

  let requestBody: unknown;
  try {
    requestBody = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: "リクエストボディをJSON形式で指定してください" },
        { status: 400 },
      );
    }
    console.error(error);
    return NextResponse.json(
      { error: "下書きの保存に失敗しました" },
      { status: 500 },
    );
  }

  if (!isDraftRequestBody(requestBody)) {
    return NextResponse.json(
      { error: "リクエストボディが不正です" },
      { status: 400 },
    );
  }

  try {
    const { name, title, content, coverImageURL, coverImageKey, categoryIds } =
      requestBody;
    const result = await prisma.$transaction(async (tx) => {
      const categories = await tx.category.findMany({
        where: { id: { in: categoryIds } },
        select: { id: true },
      });
      if (categories.length !== categoryIds.length) {
        return null;
      }

      return tx.draft.create({
        data: {
          name: name.trim(),
          title,
          content,
          coverImageURL,
          coverImageKey,
          categories: {
            create: categoryIds.map((categoryId) => ({ categoryId })),
          },
        },
        select: { id: true },
      });
    });

    if (!result) {
      return NextResponse.json(
        { error: "指定されたカテゴリのいくつかが存在しません" },
        { status: 400 },
      );
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "下書きの保存に失敗しました" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  const authError = await requireAdmin(request);
  if (authError) return authError;

  let requestBody: unknown;
  try {
    requestBody = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: "リクエストボディをJSON形式で指定してください" },
        { status: 400 },
      );
    }
    console.error(error);
    return NextResponse.json(
      { error: "下書きの削除に失敗しました" },
      { status: 500 },
    );
  }

  if (
    typeof requestBody !== "object" ||
    requestBody === null ||
    !("ids" in requestBody) ||
    !Array.isArray(requestBody.ids) ||
    requestBody.ids.length === 0 ||
    !requestBody.ids.every((id) => typeof id === "string")
  ) {
    return NextResponse.json(
      { error: "削除する下書きを選択してください" },
      { status: 400 },
    );
  }

  try {
    const result = await prisma.draft.deleteMany({
      where: { id: { in: requestBody.ids } },
    });
    return NextResponse.json({ deletedCount: result.count });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "下書きの削除に失敗しました" },
      { status: 500 },
    );
  }
}
