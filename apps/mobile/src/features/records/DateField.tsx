import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react-native";
import { COLORS } from "@/shared/lib/site";
import { daysInMonth, formatDateKo } from "@/shared/lib/date";

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
const pad = (n: number) => String(n).padStart(2, "0");

export interface DateFieldProps {
  value: string; // YYYY-MM-DD
  /** 이 날짜(포함) 이후는 선택할 수 없다 */
  max: string;
  onChange: (ymd: string) => void;
}

/** 네이티브 의존성 없는 인앱 달력. 미래 날짜는 선택 불가. */
export default function DateField({ value, max, onChange }: DateFieldProps) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState({ y: Number(value.slice(0, 4)), m: Number(value.slice(5, 7)) });
  const maxY = Number(max.slice(0, 4));
  const maxM = Number(max.slice(5, 7));
  const atMax = view.y > maxY || (view.y === maxY && view.m >= maxM);

  const move = (d: number) => {
    const idx = view.y * 12 + (view.m - 1) + d;
    setView({ y: Math.floor(idx / 12), m: (idx % 12) + 1 });
  };

  const lead = new Date(Date.UTC(view.y, view.m - 1, 1)).getUTCDay();
  const cells: (number | null)[] = [...Array<null>(lead).fill(null), ...Array.from({ length: daysInMonth(view.y, view.m) }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const rows = Array.from({ length: cells.length / 7 }, (_, r) => cells.slice(r * 7, r * 7 + 7));

  return (
    <View>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityLabel={`읽은 날짜 ${formatDateKo(value)}, 눌러서 변경`}
        accessibilityState={{ expanded: open }}
        className={`h-12 w-full flex-row items-center justify-between rounded-2xl border bg-white px-4 ${open ? "border-cta" : "border-gray-200"}`}
      >
        <Text className="text-base text-ink">{formatDateKo(value)}</Text>
        <CalendarDays size={20} color={COLORS.gray400} />
      </Pressable>
      {open ? (
        <View className="mt-2 rounded-2xl border border-gray-100 bg-gray-50 p-3">
          <View className="mb-2 flex-row items-center justify-between">
            <Pressable onPress={() => move(-1)} accessibilityRole="button" accessibilityLabel="이전 달" className="h-11 w-11 items-center justify-center">
              <ChevronLeft size={20} color={COLORS.gray500} />
            </Pressable>
            <Text className="text-[15px] font-black text-ink" accessibilityLiveRegion="polite">
              {view.y}년 {view.m}월
            </Text>
            <Pressable
              onPress={() => move(1)}
              disabled={atMax}
              accessibilityRole="button"
              accessibilityLabel="다음 달"
              className={`h-11 w-11 items-center justify-center ${atMax ? "opacity-30" : ""}`}
            >
              <ChevronRight size={20} color={COLORS.gray500} />
            </Pressable>
          </View>
          <View className="mb-1 flex-row">
            {WEEK.map((w) => (
              <Text key={w} className="flex-1 text-center text-xs font-semibold text-gray-400">
                {w}
              </Text>
            ))}
          </View>
          {rows.map((row, ri) => (
            <View key={ri} className="flex-row">
              {row.map((d, ci) => {
                if (d === null) return <View key={ci} className="h-11 flex-1" />;
                const ymd = `${view.y}-${pad(view.m)}-${pad(d)}`;
                const disabled = ymd > max;
                const selected = ymd === value;
                return (
                  <Pressable
                    key={ci}
                    disabled={disabled}
                    onPress={() => {
                      onChange(ymd);
                      setOpen(false);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={formatDateKo(ymd)}
                    accessibilityState={{ selected, disabled }}
                    className="h-11 flex-1 items-center justify-center"
                  >
                    <View className={`h-10 w-10 items-center justify-center rounded-full ${selected ? "bg-cta" : ""}`}>
                      <Text className={`text-sm ${selected ? "font-bold text-white" : disabled ? "text-gray-300" : "text-ink"}`}>{d}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
