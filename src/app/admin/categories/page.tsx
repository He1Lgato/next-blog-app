import { prisma } from "@/lib/prisma";
import CategoryList from "@/app/admin/categories/_components/CategoryList";

const Page = async () => {
  const categories = await prisma.category.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      createdAt: true,
      _count: {
        select: { posts: true },
      },
    },
  });

  return (
    <CategoryList
      categories={categories.map((category) => ({
        id: category.id,
        name: category.name,
        createdAt: category.createdAt.toISOString(),
        postCount: category._count.posts,
      }))}
    />
  );
};

export default Page;
