import Link from "next/link";
import { BookX } from "lucide-react";

export default function NotFound() {
    return (
        <main className="flex min-h-screen flex-col items-center justify-center bg-[#FDFDFD] px-6 text-center">
            <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#F9FAFB] text-gray-300">
                <BookX size={40} strokeWidth={1.5} aria-hidden="true" />
            </div>
            <p className="mb-2 text-sm font-bold text-[#16A34A]">404</p>
            <h1 className="mb-3 text-2xl font-black tracking-tight text-[#2E5A44]">페이지를 찾을 수 없어요</h1>
            <p className="mb-8 max-w-xs whitespace-pre-line text-sm leading-relaxed text-gray-500">
                {"주소가 바뀌었거나 삭제된 페이지예요.\n홈에서 다시 찾아보세요."}
            </p>
            <Link
                href="/"
                className="flex h-12 items-center justify-center rounded-2xl bg-[#16A34A] px-8 text-sm font-bold text-white shadow-[0_4px_20px_rgba(0,0,0,0.03)] transition-all active:scale-95"
            >
                홈으로 가기
            </Link>
        </main>
    );
}
