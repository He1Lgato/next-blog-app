"use client";

import { useState } from "react";
import Link from "next/link";
import dayjs from "dayjs";
import { cn } from "cn";
import { useAuth } from "@/app/_hooks/useAuth";

type PostItem = {
  id: string;
  title: string;
  createdAt: string;
  categories: { id: string; name: string }[];
};

type Props = {
  posts: PostItem[];
};

const AdminPostList: React.FC<Props> = ({ posts: initialPosts }) => {
  const { token } = useAuth();
  const [posts, setPosts] = useState(initialPosts);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const toggleSelection = (postId: string) => {
    setSelectedIds((current) =>
      current.includes(postId)
        ? current.filter((id) => id !== postId)
        : [...current, postId],
    );
  };

  const handleDelete = async () => {
    if (!token) {
      setError("ログイン状態を確認できません。再度ログインしてください。");
      return;
    }
    if (
      selectedIds.length === 0 ||
      !window.confirm(`選択した投稿 ${selectedIds.length} 件を削除しますか？`)
    ) {
      return;
    }

    setIsDeleting(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/posts", {
        method: "DELETE",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
          Authorization: token,
        },
        body: JSON.stringify({ ids: selectedIds }),
      });
      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        throw new Error(
          result.error ?? `${response.status}: ${response.statusText}`,
        );
      }

      setPosts((current) =>
        current.filter((post) => !selectedIds.includes(post.id)),
      );
      setSelectedIds([]);
    } catch (deleteError) {
      const message =
        deleteError instanceof Error
          ? deleteError.message
          : "投稿の削除に失敗しました";
      console.error("投稿の削除に失敗しました", deleteError);
      setError(message);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <main>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">投稿記事の一覧</h1>
        <div className="flex flex-wrap justify-end gap-2">
          <Link
            href="/admin/posts/new"
            className="rounded-md bg-indigo-500 px-4 py-1 font-bold text-white hover:bg-indigo-600"
          >
            新規作成
          </Link>
          <button
            type="button"
            className="rounded-md bg-red-500 px-4 py-1 font-bold text-white hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={selectedIds.length === 0 || isDeleting}
            onClick={handleDelete}
          >
            選択した投稿を削除
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="mb-3 text-red-500">
          {error}
        </div>
      )}

      {posts.length === 0 ? (
        <div className="text-gray-500">投稿記事はありません。</div>
      ) : (
        <div className="space-y-3">
          {posts.map((post) => (
            <article key={post.id} className="border border-slate-400 p-3">
              <div className="mb-1 flex items-center justify-between gap-3">
                <time
                  dateTime={post.createdAt}
                  className="text-sm text-gray-500"
                >
                  {dayjs(post.createdAt).format("YYYY-MM-DD")}
                </time>
                <div className="flex items-center gap-3">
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
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(post.id)}
                    aria-label={`「${post.title}」を削除対象に選択`}
                    disabled={isDeleting}
                    onChange={() => toggleSelection(post.id)}
                  />
                </div>
              </div>
              <h2 className="mb-2 text-lg font-semibold">{post.title}</h2>
              <div className="flex flex-wrap gap-1.5">
                {post.categories.map((category) => (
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

export default AdminPostList;
