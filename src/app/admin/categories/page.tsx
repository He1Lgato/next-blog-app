import Link from "next/link";
import dayjs from "dayjs";
import { prisma } from "@/lib/prisma";

const Page = async () => {
  const categories = await prisma.category.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      createdAt: true,
    },
  });

  return (
    <main>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">カテゴリの一覧</h1>
        <Link
          href="/admin/categories/new"
          className="rounded-md bg-indigo-500 px-4 py-1 font-bold text-white hover:bg-indigo-600"
        >
          新規作成
        </Link>
      </div>

      {categories.length === 0 ? (
        <div className="text-gray-500">カテゴリはありません。</div>
      ) : (
        <div className="space-y-2">
          {categories.map((category) => (
            <article
              key={category.id}
              className="flex items-center justify-between border border-slate-400 p-3"
            >
              <div>
                <Link
                  href={`/admin/categories/${category.id}`}
                  className="font-semibold text-indigo-600 underline"
                >
                  {category.name}
                </Link>
                <time
                  dateTime={category.createdAt.toISOString()}
                  className="ml-3 text-sm text-gray-500"
                >
                  {dayjs(category.createdAt).format("YYYY-MM-DD")}
                </time>
              </div>
              <Link
                href={`/admin/categories/${category.id}`}
                className="text-sm font-bold text-indigo-600 underline"
              >
                編集
              </Link>
            </article>
          ))}
        </div>
      )}
    </main>
  );
};

export default Page;
