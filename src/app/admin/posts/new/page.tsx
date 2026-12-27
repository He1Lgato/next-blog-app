"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSpinner } from "@fortawesome/free-solid-svg-icons";
import { cn } from "cn";
import { useAuth } from "@/app/_hooks/useAuth";
import { uploadCoverImage } from "@/utils/uploadCoverImage";

// カテゴリをフェッチしたときのレスポンスのデータ型
type CategoryApiResponse = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
};

// 投稿記事のカテゴリ選択用のデータ型
type SelectableCategory = {
  id: string;
  name: string;
  isSelect: boolean;
};

type DraftResponse = {
  title: string;
  content: string;
  coverImageKey: string | null;
  categories: { id: string }[];
};

// 投稿記事の新規作成のページ
const Page: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fetchErrorMsg, setFetchErrorMsg] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
  const [existingCoverImageKey, setExistingCoverImageKey] = useState<
    string | null
  >(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<"confirm" | "name" | null>(null);
  const [draftName, setDraftName] = useState("");
  const [pendingNavigation, setPendingNavigation] = useState<string | null>(
    null,
  );
  const currentUrl = useRef("");
  const currentHistoryState = useRef<unknown>(null);
  const initialDataLoaded = useRef(false);

  const router = useRouter();

  const { token, isLoading: isAuthLoading } = useAuth();
  const hasIncompleteFields =
    !newTitle.trim() ||
    !newContent.trim() ||
    (!coverImageFile && !existingCoverImageKey);
  const shouldConfirmBeforeNavigation =
    hasIncompleteFields &&
    Boolean(
      newTitle.trim() ||
      newContent.trim() ||
      coverImageFile ||
      existingCoverImageKey,
    );

  const requestNavigation = (href: string) => {
    if (!shouldConfirmBeforeNavigation) {
      router.push(href);
      return;
    }

    setPendingNavigation(href);
    setSubmitError(null);
    setDialog("confirm");
  };

  const startDraftSave = () => {
    setPendingNavigation("/admin/posts/new/drafts");
    setDraftName(newTitle.trim());
    setSubmitError(null);
    setDialog("name");
  };

  const handleSaveDraft = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token) {
      setSubmitError(
        "ログイン状態を確認できません。再度ログインしてください。",
      );
      return;
    }
    if (!pendingNavigation) {
      setDialog(null);
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const coverImageKey = coverImageFile
        ? await uploadCoverImage(coverImageFile)
        : existingCoverImageKey;
      const response = await fetch("/api/admin/drafts", {
        method: "POST",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
          Authorization: token,
        },
        body: JSON.stringify({
          name: draftName,
          title: newTitle,
          content: newContent,
          coverImageURL: null,
          coverImageKey,
          categoryIds: checkableCategories
            ? checkableCategories
                .filter((category) => category.isSelect)
                .map((category) => category.id)
            : [],
        }),
      });

      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        throw new Error(
          result.error ?? `${response.status}: ${response.statusText}`,
        );
      }

      router.push(pendingNavigation);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "予期せぬエラーが発生しました";
      console.error("下書きの保存に失敗しました", error);
      setSubmitError(`下書きの保存に失敗しました: ${errorMessage}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    currentUrl.current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    currentHistoryState.current = window.history.state;

    const handleClick = (event: MouseEvent) => {
      if (event.defaultPrevented || !(event.target instanceof Element)) return;
      const anchor = event.target.closest("a");
      if (
        !anchor ||
        anchor.target === "_blank" ||
        anchor.hasAttribute("download") ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const destination = new URL(anchor.href, window.location.href);
      if (
        destination.origin !== window.location.origin ||
        `${destination.pathname}${destination.search}${destination.hash}` ===
          currentUrl.current
      ) {
        return;
      }

      if (dialog) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (!shouldConfirmBeforeNavigation) return;

      event.preventDefault();
      event.stopPropagation();
      setPendingNavigation(
        `${destination.pathname}${destination.search}${destination.hash}`,
      );
      setSubmitError(null);
      setDialog("confirm");
    };

    const handlePopState = (event: PopStateEvent) => {
      const destination = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      if (destination === currentUrl.current) return;
      if (!shouldConfirmBeforeNavigation) {
        currentUrl.current = destination;
        return;
      }

      event.stopImmediatePropagation();
      window.history.pushState(
        currentHistoryState.current,
        "",
        currentUrl.current,
      );
      if (dialog) return;
      setPendingNavigation(destination);
      setSubmitError(null);
      setDialog("confirm");
    };

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!shouldConfirmBeforeNavigation) return;
      event.preventDefault();
      event.returnValue = "";
    };

    document.addEventListener("click", handleClick, true);
    window.addEventListener("popstate", handlePopState, true);
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      document.removeEventListener("click", handleClick, true);
      window.removeEventListener("popstate", handlePopState, true);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [dialog, shouldConfirmBeforeNavigation]);

  // カテゴリ配列 (State)。取得中と取得失敗時は null、既存カテゴリが0個なら []
  const [checkableCategories, setCheckableCategories] = useState<
    SelectableCategory[] | null
  >(null);

  // カテゴリと、URLで指定された下書きを読み込む
  useEffect(() => {
    if (isAuthLoading || initialDataLoaded.current) return;
    initialDataLoaded.current = true;

    const fetchInitialData = async () => {
      try {
        const categoriesResponse = await fetch("/api/categories", {
          method: "GET",
          cache: "no-store",
        });
        if (!categoriesResponse.ok) {
          throw new Error(
            `${categoriesResponse.status}: ${categoriesResponse.statusText}`,
          );
        }

        const apiResBody =
          (await categoriesResponse.json()) as CategoryApiResponse[];
        const draftId = new URLSearchParams(window.location.search).get(
          "draftId",
        );
        let draft: DraftResponse | null = null;
        if (draftId) {
          if (!token) {
            throw new Error("下書きを読み込むにはログインしてください。");
          }
          const draftResponse = await fetch(
            `/api/admin/drafts/${encodeURIComponent(draftId)}`,
            {
              cache: "no-store",
              headers: { Authorization: token },
            },
          );
          if (!draftResponse.ok) {
            const result = (await draftResponse.json()) as { error?: string };
            throw new Error(
              result.error ??
                `${draftResponse.status}: ${draftResponse.statusText}`,
            );
          }
          draft = (await draftResponse.json()) as DraftResponse;
        }

        setCheckableCategories(
          apiResBody.map((body) => ({
            id: body.id,
            name: body.name,
            isSelect:
              draft?.categories.some((category) => category.id === body.id) ??
              false,
          })),
        );
        if (draft) {
          setNewTitle(draft.title);
          setNewContent(draft.content);
          setExistingCoverImageKey(draft.coverImageKey);
        }
      } catch (error) {
        const errorMsg =
          error instanceof Error
            ? `カテゴリの一覧のフェッチに失敗しました: ${error.message}`
            : `予期せぬエラーが発生しました ${error}`;
        console.error(errorMsg);
        setFetchErrorMsg(errorMsg);
      } finally {
        // 成功した場合も失敗した場合もローディング状態を解除
        setIsLoading(false);
      }
    };

    fetchInitialData();
  }, [isAuthLoading, router, token]);

  // チェックボックスの状態 (State) を更新する関数
  const switchCategoryState = (categoryId: string) => {
    if (!checkableCategories) return;

    setCheckableCategories(
      checkableCategories.map((category) =>
        category.id === categoryId
          ? { ...category, isSelect: !category.isSelect }
          : category,
      ),
    );
  };

  const updateNewTitle = (e: React.ChangeEvent<HTMLInputElement>) => {
    // ここにタイトルのバリデーション処理を追加する
    setNewTitle(e.target.value);
  };

  const updateNewContent = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    // ここに本文のバリデーション処理を追加する
    setNewContent(e.target.value);
  };

  // フォームの送信処理
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); // この処理をしないとページがリロードされるので注意
    if (!token) {
      setSubmitError(
        "ログイン状態を確認できません。再度ログインしてください。",
      );
      return;
    }
    if (!coverImageFile && !existingCoverImageKey) {
      setSubmitError("カバー画像を選択してください。");
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const coverImageKey = coverImageFile
        ? await uploadCoverImage(coverImageFile)
        : existingCoverImageKey;
      if (!coverImageKey) {
        throw new Error("カバー画像を選択してください。");
      }
      const requestBody = {
        title: newTitle,
        content: newContent,
        coverImageURL: "",
        coverImageKey,
        categoryIds: checkableCategories
          ? checkableCategories.filter((c) => c.isSelect).map((c) => c.id)
          : [],
      };
      const requestUrl = "/api/admin/posts";
      const res = await fetch(requestUrl, {
        method: "POST",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
          Authorization: token,
        },
        body: JSON.stringify(requestBody),
      });

      if (!res.ok) {
        throw new Error(`${res.status}: ${res.statusText}`); // -> catch節に移動
      }

      const postResponse = await res.json();
      router.push(`/admin/${postResponse.id}`);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "予期せぬエラーが発生しました";
      console.error("投稿記事の作成に失敗しました", error);
      setSubmitError(`投稿記事の作成に失敗しました: ${errorMessage}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="text-gray-500">
        <FontAwesomeIcon icon={faSpinner} className="mr-1 animate-spin" />
        Loading...
      </div>
    );
  }

  if (!checkableCategories) {
    return <div className="text-red-500">{fetchErrorMsg}</div>;
  }

  return (
    <main>
      <div className="mb-4 text-2xl font-bold">投稿記事の新規作成</div>

      {isSubmitting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="flex items-center rounded-lg bg-white px-8 py-4 shadow-lg">
            <FontAwesomeIcon
              icon={faSpinner}
              className="mr-2 animate-spin text-gray-500"
            />
            <div className="flex items-center text-gray-500">処理中...</div>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className={cn("space-y-4", isSubmitting && "opacity-50")}
      >
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label htmlFor="title" className="block font-bold">
              タイトル
            </label>
            <button
              type="button"
              className="rounded-md bg-slate-500 px-4 py-1 font-bold text-white hover:bg-slate-600 disabled:cursor-not-allowed"
              disabled={isSubmitting}
              onClick={() => requestNavigation("/admin/posts/new/drafts")}
            >
              下書き
            </button>
          </div>
          <input
            type="text"
            id="title"
            name="title"
            className="w-full rounded-md border-2 px-2 py-1"
            value={newTitle}
            onChange={updateNewTitle}
            placeholder="タイトルを記入してください"
            required
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="content" className="block font-bold">
            本文
          </label>
          <textarea
            id="content"
            name="content"
            className="h-48 w-full rounded-md border-2 px-2 py-1"
            value={newContent}
            onChange={updateNewContent}
            placeholder="本文を記入してください"
            required
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="coverImage" className="block font-bold">
            カバー画像
          </label>
          <input
            type="file"
            id="coverImage"
            name="coverImage"
            accept="image/*"
            className="file:mr-2 file:rounded file:bg-blue-500 file:px-2 file:py-1 file:text-white hover:file:bg-blue-600"
            onChange={(event) =>
              setCoverImageFile(event.target.files?.[0] ?? null)
            }
            required={!existingCoverImageKey}
          />
          {coverImageFile ? (
            <div className="text-sm text-gray-500">{coverImageFile.name}</div>
          ) : (
            existingCoverImageKey && (
              <div className="text-sm text-gray-500">
                選択した下書きのカバー画像を使用します。
              </div>
            )
          )}
        </div>

        <div className="space-y-1">
          <div className="font-bold">タグ</div>
          <div className="flex flex-wrap gap-x-3.5">
            {checkableCategories.length > 0 ? (
              checkableCategories.map((c) => (
                <label key={c.id} className="flex space-x-1">
                  <input
                    id={c.id}
                    type="checkbox"
                    checked={c.isSelect}
                    className="mt-0.5 cursor-pointer"
                    onChange={() => switchCategoryState(c.id)}
                  />
                  <span className="cursor-pointer">{c.name}</span>
                </label>
              ))
            ) : (
              <div>選択可能なカテゴリが存在しません。</div>
            )}
          </div>
        </div>

        {submitError && (
          <div role="alert" className="text-red-500">
            {submitError}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            className="rounded-md bg-slate-500 px-5 py-1 font-bold text-white hover:bg-slate-600 disabled:cursor-not-allowed"
            disabled={isSubmitting}
            onClick={startDraftSave}
          >
            下書きとして保存する
          </button>
          <button
            type="submit"
            className={cn(
              "rounded-md px-5 py-1 font-bold",
              "bg-indigo-500 text-white hover:bg-indigo-600",
              "disabled:cursor-not-allowed",
            )}
            disabled={isSubmitting}
          >
            記事を投稿
          </button>
        </div>
      </form>

      {dialog === "confirm" && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="save-draft-question"
            className="w-full max-w-sm rounded-lg bg-white p-5 shadow-lg"
          >
            <h2 id="save-draft-question" className="mb-4 text-lg font-bold">
              下書きを保存しますか？
            </h2>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="rounded-md bg-indigo-500 px-4 py-1 font-bold text-white hover:bg-indigo-600"
                onClick={() => {
                  setDraftName(newTitle.trim());
                  setDialog("name");
                }}
              >
                はい
              </button>
              <button
                type="button"
                className="rounded-md bg-slate-500 px-4 py-1 font-bold text-white hover:bg-slate-600"
                onClick={() => {
                  if (pendingNavigation) router.push(pendingNavigation);
                }}
              >
                いいえ
              </button>
              <button
                type="button"
                className="rounded-md border border-slate-400 px-4 py-1 font-bold hover:bg-slate-100"
                onClick={() => {
                  setDialog(null);
                  setPendingNavigation(null);
                }}
              >
                キャンセル
              </button>
            </div>
          </section>
        </div>
      )}

      {dialog === "name" && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="draft-name-heading"
            className="w-full max-w-sm rounded-lg bg-white p-5 shadow-lg"
          >
            <h2 id="draft-name-heading" className="mb-3 text-lg font-bold">
              下書き名
            </h2>
            <form onSubmit={handleSaveDraft} className="space-y-4">
              <label htmlFor="draftName" className="block font-bold">
                下書き名を入力してください
              </label>
              <input
                autoFocus
                required
                type="text"
                id="draftName"
                value={draftName}
                onChange={(event) => setDraftName(event.target.value)}
                className="w-full rounded-md border-2 px-2 py-1"
              />
              {submitError && (
                <div role="alert" className="text-sm text-red-500">
                  {submitError}
                </div>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-md bg-indigo-500 px-4 py-1 font-bold text-white hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  保存する
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  className="rounded-md border border-slate-400 px-4 py-1 font-bold hover:bg-slate-100 disabled:cursor-not-allowed"
                  onClick={() => {
                    setDialog(null);
                    setPendingNavigation(null);
                    setSubmitError(null);
                  }}
                >
                  キャンセル
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
};

export default Page;
