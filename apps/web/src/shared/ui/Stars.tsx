import { Star } from "lucide-react";

/** 0.5 단위 별점 표시. rating 0~5 */
export function StarsDisplay({ rating, size = 14, className = "" }: { rating: number; size?: number; className?: string }) {
    return (
        <span className={`inline-flex items-center gap-0.5 ${className}`} role="img" aria-label={`별점 ${rating}점`}>
            {[0, 1, 2, 3, 4].map((i) => {
                const fill = Math.max(0, Math.min(1, rating - i));
                return (
                    <span key={i} className="relative inline-block" style={{ width: size, height: size }} aria-hidden>
                        <Star size={size} className="absolute inset-0 text-gray-200" fill="currentColor" strokeWidth={0} />
                        <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                            <Star size={size} className="text-[#FACC15]" fill="currentColor" strokeWidth={0} />
                        </span>
                    </span>
                );
            })}
        </span>
    );
}
