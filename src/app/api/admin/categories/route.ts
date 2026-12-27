import { prisma } from "@/lib/prisma";
import { NextResponse, NextRequest } from "next/server";
import { Category } from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/requireAdmin";

type RequestBody = {
  name: string;
};

export const POST = async (req: NextRequest) => {
  try {
    const { name }: RequestBody = await req.json();
    const category: Category = await prisma.category.create({
      data: {
        name,
      },
    });
    return NextResponse.json(category);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "カテゴリの作成に失敗しました" },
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
      { error: "カテゴリの削除に失敗しました" },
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
      { error: "削除するカテゴリを選択してください" },
      { status: 400 },
    );
  }

  try {
    const result = await prisma.category.deleteMany({
      where: { id: { in: requestBody.ids } },
    });
    return NextResponse.json({ deletedCount: result.count });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "カテゴリの削除に失敗しました" },
      { status: 500 },
    );
  }
}
