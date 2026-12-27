import { prisma } from "@/lib/prisma";
import AdminPostList from "@/app/admin/posts/_components/AdminPostList";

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
    <AdminPostList
      posts={posts.map((post) => ({
        id: post.id,
        title: post.title,
        createdAt: post.createdAt.toISOString(),
        categories: post.categories.map(({ category }) => category),
      }))}
    />
  );
};

export default Page;
