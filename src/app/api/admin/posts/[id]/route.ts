import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type RequestBody = {
  title: string;
  content: string;
  coverImageURL: string;
  coverImageKey: string | null;
  categoryIds: string[];
};

type RouteParams = {
  params: Promise<{ id: string }>;
};

const isJsonObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isRequestBody = (value: unknown): value is RequestBody => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  return (
    "title" in value &&
    typeof value.title === "string" &&
    "content" in value &&
    typeof value.content === "string" &&
    "coverImageURL" in value &&
    typeof value.coverImageURL === "string" &&
    "coverImageKey" in value &&
    (typeof value.coverImageKey === "string" || value.coverImageKey === null) &&
    "categoryIds" in value &&
    Array.isArray(value.categoryIds) &&
    value.categoryIds.every((categoryId) => typeof categoryId === "string")
  );
};

export async function PUT(request: Request, routeParams: RouteParams) {
  try {
    const { id } = await routeParams.params;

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
      throw error;
    }

    if (!isRequestBody(requestBody)) {
      return NextResponse.json(
        { error: "リクエストボディが不正です" },
        { status: 400 },
      );
    }

    const { title, content, coverImageURL, coverImageKey, categoryIds } =
      requestBody;
    const result = await prisma.$transaction(async (tx) => {
      const existingPost = await tx.post.findUnique({
        where: { id },
        select: { id: true },
      });
      if (!existingPost) {
        return { status: 404 as const };
      }

      const categories = await tx.category.findMany({
        where: { id: { in: categoryIds } },
        select: { id: true },
      });
      if (categories.length !== categoryIds.length) {
        return { status: 400 as const };
      }

      const post = await tx.post.update({
        where: { id },
        data: {
          title,
          content,
          coverImageURL,
          coverImageKey,
          categories: {
            deleteMany: {},
            create: categoryIds.map((categoryId) => ({ categoryId })),
          },
        },
      });

      return { status: 200 as const, post };
    });

    if (result.status === 404) {
      return NextResponse.json(
        { error: "指定idの投稿記事が見つかりません" },
        { status: 404 },
      );
    }
    if (result.status === 400) {
      return NextResponse.json(
        { error: "指定されたカテゴリのいくつかが存在しません" },
        { status: 400 },
      );
    }

    return NextResponse.json(result.post);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "投稿記事の更新に失敗しました" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request, routeParams: RouteParams) {
  try {
    const { id } = await routeParams.params;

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
      throw error;
    }

    if (!isJsonObject(requestBody)) {
      return NextResponse.json(
        { error: "リクエストボディが不正です" },
        { status: 400 },
      );
    }

    const deletedPost = await prisma.$transaction(async (tx) => {
      const post = await tx.post.findUnique({
        where: { id },
        select: { id: true, title: true },
      });
      if (!post) {
        return null;
      }

      await tx.post.delete({ where: { id } });
      return post;
    });

    if (!deletedPost) {
      return NextResponse.json(
        { error: "指定idの投稿記事が見つかりません" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      msg: `「${deletedPost.title}」を削除しました。`,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "投稿記事の削除に失敗しました" },
      { status: 500 },
    );
  }
}