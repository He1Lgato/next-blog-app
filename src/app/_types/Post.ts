import type { Category } from "./Category";
import type { CoverImage } from "./CoverImage";

export type Post = {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  categories: Category[];
  coverImage: CoverImage;
};

export type PostSummaryData = Pick<
  Post,
  "id" | "title" | "content" | "createdAt" | "categories"
>;
