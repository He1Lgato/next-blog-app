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
            "flex flex-wrap items-center justify-between gap-2",
            "text-base font-bold text-gray-800 sm:text-lg",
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
          <nav className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
            {!isLoading &&
              (session ? (
                <button onClick={logout}>Logout</button>
              ) : (
                <Link href="/login">Login</Link>
              ))}
            <Link href="/about">About</Link>
            {isAdminPage && (
              <>
                <details className="relative md:hidden">
                  <summary className="cursor-pointer">管理者機能</summary>
                  <div className="absolute top-full right-0 z-50 mt-1 min-w-max rounded-md border border-slate-300 bg-white p-2 text-gray-800 shadow-lg">
                    <Link
                      href="/admin/posts"
                      className="block rounded px-3 py-2 hover:bg-slate-100"
                    >
                      投稿管理
                    </Link>
                    <Link
                      href="/admin/categories"
                      className="block rounded px-3 py-2 hover:bg-slate-100"
                    >
                      カテゴリ管理
                    </Link>
                  </div>
                </details>
                <Link href="/admin/posts" className="hidden md:inline">
                  投稿管理
                </Link>
                <Link href="/admin/categories" className="hidden md:inline">
                  カテゴリー管理
                </Link>
              </>
            )}
          </nav>
        </div>
      </div>
    </header>
  );
};

export default Header;
