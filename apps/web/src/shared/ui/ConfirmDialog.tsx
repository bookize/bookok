"use client";

import { useEffect } from "react";

interface ConfirmDialogProps {
    open: boolean;
    title: string;
    description?: string;
    confirmLabel: string;
    cancelLabel?: string;
    /** 진행 중이면 버튼을 잠그고 닫기를 막는다 */
    busy?: boolean;
    destructive?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

export default function ConfirmDialog({
    open,
    title,
    description,
    confirmLabel,
    cancelLabel = "취소",
    busy = false,
    destructive = false,
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e: KeyboardEvent) => e.key === "Escape" && !busy && onCancel();
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [open, busy, onCancel]);

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-110 flex items-center justify-center px-6">
            <div className="absolute inset-0 bg-black/50 animate-in fade-in duration-200" onClick={() => !busy && onCancel()} aria-hidden />
            <div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="confirm-title"
                aria-describedby={description ? "confirm-desc" : undefined}
                className="relative w-full max-w-sm rounded-[28px] bg-white p-6 shadow-xl animate-in zoom-in-95 fade-in duration-200"
            >
                <h2 id="confirm-title" className="text-lg font-black text-[#1A1A1A]">{title}</h2>
                {description && <p id="confirm-desc" className="mt-2 text-sm leading-relaxed text-gray-600 whitespace-pre-line">{description}</p>}
                <div className="mt-6 flex gap-3">
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={busy}
                        className="h-12 flex-1 rounded-2xl bg-gray-50 text-[15px] font-bold text-gray-700 active:scale-95 transition-transform disabled:opacity-50"
                    >
                        {cancelLabel}
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={busy}
                        className={`h-12 flex-1 rounded-2xl text-[15px] font-bold text-white active:scale-95 transition-transform disabled:opacity-60 ${destructive ? "bg-[#DC2626]" : "bg-[#16A34A]"}`}
                    >
                        {busy ? "처리 중..." : confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}
