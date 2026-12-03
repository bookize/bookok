"use client";

import { Sparkles } from "lucide-react";
import Header from "@widgets/layout/Header";
import ComingSoon from "@shared/ui/ComingSoon";

// TODO: bookok-api(고민 기반 3권 추천) 연결 — docs/plan.md §3.1
export default function RecommendPage() {
    return (
        <>
            <Header />
            <ComingSoon
                icon={Sparkles}
                title="맞춤 추천을 준비하고 있어요"
                description={"요즘 고민과 취향에 맞는 책을\n골라드릴게요."}
            />
        </>
    );
}
