import Link from "next/link";
import dayjs from "dayjs";
import { prisma } from "@/lib/prisma";
import { cn } from "cn";

const Page: React.FC = async () => {
  const posts = await prisma.post.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      createdAt: true,
      categories: {
        select: {
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  });

  return (
    <main>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">投稿記事の一覧</h1>
        <Link
          href="/admin/posts/new"
          className="rounded-md bg-indigo-500 px-4 py-1 font-bold text-white hover:bg-indigo-600"
        >
          新規作成
        </Link>
      </div>

      {posts.length === 0 ? (
        <div className="text-gray-500">投稿記事はありません。</div>
      ) : (
        <div className="space-y-3">
          {posts.map((post) => (
            <article key={post.id} className="border border-slate-400 p-3">
              <div className="mb-1 flex items-center justify-between gap-3">
                <time
                  dateTime={post.createdAt.toISOString()}
                  className="text-sm text-gray-500"
                >
                  {dayjs(post.createdAt).format("YYYY-MM-DD")}
                </time>
                <div className="flex gap-3">
                  <Link
                    href={`/posts/${post.id}`}
                    className="text-sm text-slate-600 underline"
                  >
                    公開ページ
                  </Link>
                  <Link
                    href={`/admin/posts/${post.id}`}
                    className="text-sm font-bold text-indigo-600 underline"
                  >
                    編集
                  </Link>
                </div>
              </div>
              <h2 className="mb-2 text-lg font-semibold">{post.title}</h2>
              <div className="flex flex-wrap gap-1.5">
                {post.categories.map(({ category }) => (
                  <span
                    key={category.id}
                    className={cn(
                      "rounded-md border border-slate-400 px-2 py-0.5",
                      "text-xs font-bold text-slate-500",
                    )}
                  >
                    {category.name}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
};

export default Page;
