"use client";
import { cn } from "cn";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHeart } from "@fortawesome/free-solid-svg-icons";
import { faHeartBroken } from "@fortawesome/free-solid-svg-icons";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { supabase } from "@/utils/supabase"; // ◀ 追加
import { useAuth } from "@/app/_hooks/useAuth"; // ◀ 追加
import { useRouter } from "next/navigation"; // ◀ 追加

const Header: React.FC = () => {
  const router = useRouter();
  const { isLoading, session } = useAuth();
  const logout = async () => {
    await supabase.auth.signOut();
    router.replace("/");
  };
  const pathname = usePathname();
  const isAdminPage = pathname === "/admin" || pathname.startsWith("/admin/");

  return (
    <header>
      <div className="bg-[#D2B48C] py-2">
        <div
          className={cn(
            "mx-4 max-w-2xl md:mx-auto",
            "flex items-center justify-between",
            "text-lg font-bold text-gray-800",
          )}
        >
          <div>
            <Link href={isAdminPage ? "/admin" : "/"}>
              <FontAwesomeIcon
                icon={isAdminPage ? faHeart : faHeartBroken}
                className="mr-1"
              />
              BlogTest
            </Link>
          </div>
          <div className="flex gap-3">
            {!isLoading &&
              (session ? (
                <button onClick={logout}>Logout</button>
              ) : (
                <Link href="/login">Login</Link>
              ))}
            <Link href="/about">About</Link>
            {isAdminPage && (
              <>
                <Link href="/admin/posts">投稿管理</Link>
                <Link href="/admin/categories">カテゴリー管理</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
