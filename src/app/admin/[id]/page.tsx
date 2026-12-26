import Image from "next/image";
import { notFound } from "next/navigation";
import DOMPurify from "isomorphic-dompurify";
import { prisma } from "@/lib/prisma";
import { supabase } from "@/utils/supabase";

type Props = {
  params: Promise<{ id: string }>;
};

const Page = async ({ params }: Props) => {
  const { id } = await params;
  const post = await prisma.post.findUnique({
    where: { id },
    select: {
      title: true,
      content: true,
      coverImageURL: true,
      coverImageKey: true,
    },
  });

  if (!post) {
    notFound();
  }

  const safeHTML = DOMPurify.sanitize(post.content, {
    ALLOWED_TAGS: ["b", "strong", "i", "em", "u", "br"],
  });
  const coverImageURL = post.coverImageKey
    ? supabase.storage.from("cover-image").getPublicUrl(post.coverImageKey).data
        .publicUrl
    : post.coverImageURL;

  return (
    <main>
      <div className="space-y-2">
        <div className="mb-2 text-2xl font-bold">{post.title}</div>
        <div className="relative aspect-video">
          <Image
            src={coverImageURL}
            alt={post.title}
            fill
            preload
            unoptimized
            sizes="(max-width: 672px) 100vw, 672px"
            className="rounded-xl object-contain"
          />
        </div>
        <div dangerouslySetInnerHTML={{ __html: safeHTML }} />
      </div>
    </main>
  );
};

export default Page;
