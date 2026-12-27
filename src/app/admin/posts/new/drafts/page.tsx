"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSpinner } from "@fortawesome/free-solid-svg-icons";
import { useAuth } from "@/app/_hooks/useAuth";

type DraftSummary = {
  id: string;
  name: string;
};

const Page: React.FC = () => {
  const { isLoading, token } = useAuth();
  const [drafts, setDrafts] = useState<DraftSummary[] | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (isLoading || !token) return;

    const fetchDrafts = async () => {
      try {
        const response = await fetch("/api/admin/drafts", {
          cache: "no-store",
          headers: { Authorization: token },
        });
        if (!response.ok) {
          const result = (await response.json()) as { error?: string };
          throw new Error(
            result.error ?? `${response.status}: ${response.statusText}`,
          );
        }
        setDrafts((await response.json()) as DraftSummary[]);
      } catch (fetchError) {
        const message =
          fetchError instanceof Error
            ? fetchError.message
            : "下書きの一覧の取得に失敗しました";
        console.error("下書きの一覧の取得に失敗しました", fetchError);
        setError(message);
      }
    };

    fetchDrafts();
  }, [isLoading, token]);

  const toggleSelection = (draftId: string) => {
    setSelectedIds((current) =>
      current.includes(draftId)
        ? current.filter((id) => id !== draftId)
        : [...current, draftId],
    );
  };

  const handleDelete = async () => {
    if (
      !token ||
      selectedIds.length === 0 ||
      !window.confirm(`選択した下書き ${selectedIds.length} 件を削除しますか？`)
    ) {
      return;
    }

    setIsDeleting(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/drafts", {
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

      setDrafts(
        (current) =>
          current?.filter((draft) => !selectedIds.includes(draft.id)) ?? [],
      );
      setSelectedIds([]);
    } catch (deleteError) {
      const message =
        deleteError instanceof Error
          ? deleteError.message
          : "下書きの削除に失敗しました";
      console.error("下書きの削除に失敗しました", deleteError);
      setError(message);
    } finally {
      setIsDeleting(false);
    }
  };

  const displayError =
    error ??
    (!isLoading && !token
      ? "ログイン状態を確認できません。再度ログインしてください。"
      : null);

  return (
    <main>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">下書きの一覧</h1>
        <div className="flex gap-2">
          <Link
            href="/admin/posts/new"
            className="rounded-md bg-indigo-500 px-4 py-1 font-bold text-white hover:bg-indigo-600"
          >
            作成画面へ戻る
          </Link>
          <button
            type="button"
            className="rounded-md bg-red-500 px-4 py-1 font-bold text-white hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={selectedIds.length === 0 || isDeleting}
            onClick={handleDelete}
          >
            選択した下書きを削除
          </button>
        </div>
      </div>

      {displayError ? (
        <div role="alert" className="text-red-500">
          {displayError}
        </div>
      ) : drafts === null ? (
        <div className="text-gray-500">
          <FontAwesomeIcon icon={faSpinner} className="mr-1 animate-spin" />
          Loading...
        </div>
      ) : drafts.length === 0 ? (
        <div className="text-gray-500">下書きはありません。</div>
      ) : (
        <ul className="space-y-2">
          {drafts.map((draft) => (
            <li
              key={draft.id}
              className="flex items-center justify-between gap-3 border border-slate-400 px-3 py-2"
            >
              <Link
                href={`/admin/posts/new?draftId=${encodeURIComponent(draft.id)}`}
                className="min-w-0 flex-1 truncate font-semibold text-indigo-600 hover:underline"
              >
                {draft.name}
              </Link>
              <input
                type="checkbox"
                checked={selectedIds.includes(draft.id)}
                aria-label={`「${draft.name}」を削除対象に選択`}
                disabled={isDeleting}
                onChange={() => toggleSelection(draft.id)}
              />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
};

export default Page;
