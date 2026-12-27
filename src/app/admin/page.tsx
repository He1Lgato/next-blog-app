import Link from "next/link";
import PostList from "@/app/_components/PostList";

const Page: React.FC = () => {
  return (
    <>
      <PostList detailPathPrefix="/admin" />
      <Link
        href="/admin/posts/new"
        className="fixed bottom-6 right-6 z-40 rounded-full bg-indigo-600 px-6 py-3 font-bold text-white shadow-lg hover:bg-indigo-700"
      >
        投稿を作成
      </Link>
    </>
  );
};

export default Page;
