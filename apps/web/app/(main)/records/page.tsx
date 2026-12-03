"use client";

import { useRouter } from "next/navigation";
import { BookMarked } from "lucide-react";
import Header from "@widgets/layout/Header";
import ComingSoon from "@shared/ui/ComingSoon";

// TODO(P2): 독서 기록 목록(서재·리스트·캘린더)과 통계 — docs/plan.md §4
export default function RecordsPage() {
    const router = useRouter();
    return (
        <>
            <Header />
            <ComingSoon
                icon={BookMarked}
                title="독서 기록이 곧 열려요"
                description={"읽은 책의 날짜·평점·서평을 남기고\n연·월·카테고리별 통계를 볼 수 있어요."}
                actionLabel="읽을 책 찾아보기"
                onAction={() => router.push("/search")}
            />
        </>
    );
}
