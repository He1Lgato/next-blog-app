"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSpinner } from "@fortawesome/free-solid-svg-icons";
import { cn } from "cn";
import type { Category } from "@/app/_types/Category";
import { useAuth } from "@/app/_hooks/useAuth";
import { uploadCoverImage } from "@/utils/uploadCoverImage";

type PostEditData = {
  title: string;
  content: string;
  coverImageURL: string;
  coverImageKey: string | null;
  categoryIds: string[];
};

type Props = {
  postId: string;
  initialPost: PostEditData;
  categories: Category[];
};

const PostEditor: React.FC<Props> = ({ postId, initialPost, categories }) => {
  const router = useRouter();
  const { session } = useAuth();
  const [post, setPost] = useState(initialPost);
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const updatePost = <K extends keyof PostEditData>(
    key: K,
    value: PostEditData[K],
  ) => {
    setPost((current) => ({ ...current, [key]: value }));
  };

  const toggleCategory = (categoryId: string) => {
    updatePost(
      "categoryIds",
      post.categoryIds.includes(categoryId)
        ? post.categoryIds.filter((id) => id !== categoryId)
        : [...post.categoryIds, categoryId],
    );
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      if (coverImageFile && !session) {
        throw new Error("画像をアップロードするにはログインしてください。");
      }
      const coverImageKey = coverImageFile
        ? await uploadCoverImage(coverImageFile)
        : post.coverImageKey;
      const response = await fetch(`/api/admin/posts/${encodeURIComponent(postId)}`, {
        method: "PUT",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...post, coverImageKey }),
      });

      if (!response.ok) {
        throw new Error(`${response.status}: ${response.statusText}`);
      }

      router.push("/admin/posts");
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "投稿記事の更新に失敗しました";
      console.error(errorMessage);
      setSubmitError(`投稿記事の更新に失敗しました: ${errorMessage}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`投稿記事「${post.title}」を削除しますか？`)) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const response = await fetch(
        `/api/admin/posts/${encodeURIComponent(postId)}`,
        {
          method: "DELETE",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        },
      );

      if (!response.ok) {
        throw new Error(`${response.status}: ${response.statusText}`);
      }

      router.replace("/admin/posts");
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "投稿記事の削除に失敗しました";
      console.error(errorMessage);
      setSubmitError(`投稿記事の削除に失敗しました: ${errorMessage}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">投稿記事の編集</h1>
        <Link href="/admin/posts" className="text-indigo-600 underline">
          一覧に戻る
        </Link>
      </div>

      <form
        onSubmit={handleSubmit}
        className={cn("space-y-4", isSubmitting && "opacity-50")}
      >
        <div className="space-y-1">
          <label htmlFor="title" className="block font-bold">
            タイトル
          </label>
          <input
            type="text"
            id="title"
            className="w-full rounded-md border-2 px-2 py-1"
            value={post.title}
            onChange={(event) => updatePost("title", event.target.value)}
            required
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="content" className="block font-bold">
            本文
          </label>
          <textarea
            id="content"
            className="h-48 w-full rounded-md border-2 px-2 py-1"
            value={post.content}
            onChange={(event) => updatePost("content", event.target.value)}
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
            accept="image/*"
            className="file:mr-2 file:rounded file:bg-blue-500 file:px-2 file:py-1 file:text-white hover:file:bg-blue-600"
            onChange={(event) =>
              setCoverImageFile(event.target.files?.[0] ?? null)
            }
          />
          <div className="text-sm text-gray-500">
            新しい画像を選ばない場合は現在の画像を使用します。
          </div>
          {coverImageFile && (
            <div className="text-sm text-gray-500">{coverImageFile.name}</div>
          )}
        </div>

        <fieldset className="space-y-1">
          <legend className="font-bold">カテゴリ</legend>
          <div className="flex flex-wrap gap-x-3.5">
            {categories.length > 0 ? (
              categories.map((category) => (
                <label key={category.id} className="flex space-x-1">
                  <input
                    type="checkbox"
                    checked={post.categoryIds.includes(category.id)}
                    onChange={() => toggleCategory(category.id)}
                  />
                  <span>{category.name}</span>
                </label>
              ))
            ) : (
              <div>選択可能なカテゴリがありません。</div>
            )}
          </div>
        </fieldset>

        {submitError && (
          <div role="alert" className="text-red-500">
            {submitError}
          </div>
        )}

        <div className="flex justify-between">
          <button
            type="button"
            className="rounded-md bg-red-500 px-5 py-1 font-bold text-white hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={handleDelete}
            disabled={isSubmitting}
          >
            投稿を削除
          </button>
          <button
            type="submit"
            className="rounded-md bg-indigo-500 px-5 py-1 font-bold text-white hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isSubmitting}
          >
            変更を保存
          </button>
        </div>
      </form>

      {isSubmitting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="flex items-center rounded-lg bg-white px-8 py-4 shadow-lg">
            <FontAwesomeIcon
              icon={faSpinner}
              className="mr-2 animate-spin text-gray-500"
            />
            <div className="text-gray-500">処理中...</div>
          </div>
        </div>
      )}
    </main>
  );
};

export default PostEditor;
