import { prisma } from "@/lib/prisma";
import { NextResponse, NextRequest } from "next/server";
import type { Post } from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/requireAdmin";

type RequestBody = {
  title: string;
  content: string;
  coverImageURL: string;
  coverImageKey: string;
  categoryIds: string[];
};

type DeleteRequestBody = {
  ids: string[];
};

const isDeleteRequestBody = (value: unknown): value is DeleteRequestBody =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  "ids" in value &&
  Array.isArray(value.ids) &&
  value.ids.length > 0 &&
  value.ids.every((id) => typeof id === "string");

export const POST = async (req: NextRequest) => {
  try {
    const requestBody: RequestBody = await req.json();

    const authError = await requireAdmin(req);
    if (authError) return authError;

    // 分割代入
    const { title, content, coverImageURL, coverImageKey, categoryIds } =
      requestBody;

    // categoryIds で指定されるカテゴリがDB上に存在するか確認
    const categories = await prisma.category.findMany({
      where: {
        id: {
          in: categoryIds,
        },
      },
    });
    if (categories.length !== categoryIds.length) {
      return NextResponse.json(
        { error: "指定されたカテゴリのいくつかが存在しません" },
        { status: 400 }, // 400: Bad Request
      );
    }

    // 投稿記事テーブルにレコードを追加
    const post: Post = await prisma.post.create({
      data: {
        title, // title: title の省略形であることに注意。以下も同様
        content,
        coverImageURL,
        coverImageKey,
      },
    });

    // 中間テーブルにレコードを追加
    for (const categoryId of categoryIds) {
      await prisma.postCategory.create({
        data: {
          postId: post.id,
          categoryId: categoryId,
        },
      });
    }

    return NextResponse.json(post);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "投稿記事の作成に失敗しました" },
      { status: 500 },
    );
  }
};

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
      { error: "投稿記事の削除に失敗しました" },
      { status: 500 },
    );
  }

  if (!isDeleteRequestBody(requestBody)) {
    return NextResponse.json(
      { error: "削除する投稿記事を選択してください" },
      { status: 400 },
    );
  }

  try {
    const result = await prisma.post.deleteMany({
      where: { id: { in: requestBody.ids } },
    });
    return NextResponse.json({ deletedCount: result.count });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "投稿記事の削除に失敗しました" },
      { status: 500 },
    );
  }
}
