"use client";

import { useRouter } from "next/navigation";
import { ChevronLeft, MessageCircle } from "lucide-react";
import ComingSoon from "@shared/ui/ComingSoon";

// TODO(P4): AI 사서 — bookok-api `/api/librarian/*` (OpenAI, 내 기록 맥락 포함). 하단 탭이 숨겨지는 화면이라 뒤로가기를 둔다.
export default function ChatPage() {
    const router = useRouter();
    return (
        <div className="pt-[env(safe-area-inset-top,0px)]">
            <div className="max-w-[640px] mx-auto px-2 h-14 flex items-center">
                <button onClick={() => router.back()} className="p-2 text-gray-800" aria-label="뒤로가기">
                    <ChevronLeft size={26} />
                </button>
                <span className="font-black text-[16px] tracking-tight">북콕 AI 사서</span>
            </div>
            <ComingSoon
                icon={MessageCircle}
                title="AI 사서를 준비하고 있어요"
                description={"읽은 책을 바탕으로\n다음에 읽을 책을 함께 찾아드릴게요."}
            />
        </div>
    );
}
