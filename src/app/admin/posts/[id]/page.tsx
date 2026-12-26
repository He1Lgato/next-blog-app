import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import PostEditor from "@/app/admin/posts/_components/PostEditor";

type Props = {
  params: Promise<{ id: string }>;
};

const Page = async ({ params }: Props) => {
  const { id } = await params;
  const post = await prisma.post.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      content: true,
      coverImageURL: true,
      coverImageKey: true,
      categories: {
        select: {
          categoryId: true,
        },
      },
    },
  });

  if (!post) {
    notFound();
  }

  const categories = await prisma.category.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true },
  });

  return (
    <PostEditor
      key={post.id}
      postId={post.id}
      initialPost={{
        title: post.title,
        content: post.content,
        coverImageURL: post.coverImageURL,
        coverImageKey: post.coverImageKey,
        categoryIds: post.categories.map(({ categoryId }) => categoryId),
      }}
      categories={categories}
    />
  );
};

export default Page;
