"use client";

import { useState } from "react";
import Link from "next/link";
import dayjs from "dayjs";
import { useAuth } from "@/app/_hooks/useAuth";

type CategoryItem = {
  id: string;
  name: string;
  createdAt: string;
  postCount: number;
};

type Props = {
  categories: CategoryItem[];
};

const CategoryList: React.FC<Props> = ({ categories: initialCategories }) => {
  const { token } = useAuth();
  const [categories, setCategories] = useState(initialCategories);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const toggleSelection = (categoryId: string) => {
    setSelectedIds((current) =>
      current.includes(categoryId)
        ? current.filter((id) => id !== categoryId)
        : [...current, categoryId],
    );
  };

  const handleDelete = async () => {
    if (!token) {
      setError("ログイン状態を確認できません。再度ログインしてください。");
      return;
    }
    if (selectedIds.length === 0) {
      return;
    }

    const categoriesInUse = categories.filter(
      (category) => selectedIds.includes(category.id) && category.postCount > 0,
    );
    const confirmationMessage =
      categoriesInUse.length > 0
        ? `${categoriesInUse
            .map(
              (category) =>
                `${category.name}カテゴリは${category.postCount}件の投稿に使われています。`,
            )
            .join("\n")}\n本当に削除しますか？`
        : `選択したカテゴリ ${selectedIds.length} 件を削除しますか？`;
    if (!window.confirm(confirmationMessage)) return;

    setIsDeleting(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/categories", {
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

      setCategories((current) =>
        current.filter((category) => !selectedIds.includes(category.id)),
      );
      setSelectedIds([]);
    } catch (deleteError) {
      const message =
        deleteError instanceof Error
          ? deleteError.message
          : "カテゴリの削除に失敗しました";
      console.error("カテゴリの削除に失敗しました", deleteError);
      setError(message);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <main>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">カテゴリの一覧</h1>
        <div className="flex flex-wrap justify-end gap-2">
          <Link
            href="/admin/categories/new"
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
            選択したカテゴリを削除
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="mb-3 text-red-500">
          {error}
        </div>
      )}

      {categories.length === 0 ? (
        <div className="text-gray-500">カテゴリはありません。</div>
      ) : (
        <div className="space-y-2">
          {categories.map((category) => (
            <article
              key={category.id}
              className="flex items-center justify-between gap-3 border border-slate-400 p-3"
            >
              <div className="min-w-0">
                <Link
                  href={`/admin/categories/${category.id}`}
                  className="font-semibold text-indigo-600 underline"
                >
                  {category.name}
                </Link>
                <time
                  dateTime={category.createdAt}
                  className="ml-3 text-sm text-gray-500"
                >
                  {dayjs(category.createdAt).format("YYYY-MM-DD")}
                </time>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <Link
                  href={`/admin/categories/${category.id}`}
                  className="text-sm font-bold text-indigo-600 underline"
                >
                  編集
                </Link>
                <input
                  type="checkbox"
                  checked={selectedIds.includes(category.id)}
                  aria-label={`「${category.name}」を削除対象に選択`}
                  disabled={isDeleting}
                  onChange={() => toggleSelection(category.id)}
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
};

export default CategoryList;
