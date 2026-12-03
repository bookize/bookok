import type { LucideIcon } from "lucide-react";
import EmptyState from "./EmptyState";

interface ComingSoonProps {
    icon: LucideIcon;
    title: string;
    description: string;
    actionLabel?: string;
    onAction?: () => void;
}

/** 아직 구현되지 않은 화면의 안내. 단계별 출시 중 빈 화면 대신 보여준다. */
export default function ComingSoon(props: ComingSoonProps) {
    return (
        <div className="max-w-[640px] mx-auto px-4 py-16">
            <EmptyState {...props} />
        </div>
    );
}
