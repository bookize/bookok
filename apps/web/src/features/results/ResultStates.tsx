import { AlertTriangle, BookX, Loader2 } from "lucide-react";
import EmptyState from "@shared/ui/EmptyState";

export function ResultLoading() {
    return (
        <div role="status" aria-live="polite" className="py-20 flex flex-col items-center gap-4 text-center">
            <Loader2 size={32} className="animate-spin text-[#16A34A]" />
            <p className="text-sm font-medium text-[#1A1A1A]">고민에 맞는 책을 찾고 있어요</p>
            <p className="text-xs text-[#6B7280]">처음에는 최대 30초쯤 걸릴 수 있어요.</p>
        </div>
    );
}

export function ResultError({ message, onRetry }: { message: string; onRetry: () => void }) {
    return (
        <div role="alert">
            <EmptyState icon={AlertTriangle} title="추천을 가져오지 못했어요" description={message} actionLabel="다시 시도" onAction={onRetry} />
        </div>
    );
}

export function ResultEmpty({ onEdit }: { onEdit: () => void }) {
    return (
        <EmptyState
            icon={BookX}
            title="조건에 맞는 책을 찾지 못했어요"
            description={"분야를 바꾸거나 분량을\n넓혀서 다시 찾아볼까요?"}
            actionLabel="조건 바꾸기"
            onAction={onEdit}
        />
    );
}

export function ResultNoRequest({ onStart }: { onStart: () => void }) {
    return (
        <EmptyState
            icon={BookX}
            title="추천 조건이 없어요"
            description={"조건을 입력하면\n맞춤 책을 골라드릴게요."}
            actionLabel="조건 입력하기"
            onAction={onStart}
        />
    );
}

export function ConcernNotAppliedBanner() {
    return (
        <p role="note" className="rounded-2xl bg-[#FACC15]/15 border border-[#FACC15]/40 px-4 py-3 text-xs leading-relaxed text-[#1A1A1A] break-keep">
            지금은 고민 내용을 반영하지 못해 많이 읽힌 책 순으로 골랐어요.
        </p>
    );
}

export function DemoBadge() {
    return (
        <span className="inline-flex items-center rounded-full bg-[#FACC15] px-2.5 py-1 text-[11px] font-bold text-[#1A1A1A]">
            데모 데이터
        </span>
    );
}
