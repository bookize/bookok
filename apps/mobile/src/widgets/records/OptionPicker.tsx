import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Check, ChevronDown } from "lucide-react-native";
import { BottomSheet } from "@/shared/ui";
import { COLORS } from "@/shared/lib/site";

export interface PickerOption<T extends string | number> {
  value: T;
  label: string;
}

export interface OptionPickerProps<T extends string | number> {
  label: string;
  value: T;
  options: PickerOption<T>[];
  onChange: (v: T) => void;
  disabled?: boolean;
}

/** 알약 모양 선택 버튼 + 하단 시트 목록 (웹의 select 대응) */
export default function OptionPicker<T extends string | number>({ label, value, options, onChange, disabled = false }: OptionPickerProps<T>) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value)?.label ?? "";
  return (
    <View className="min-w-0 flex-1">
      <Pressable
        onPress={() => setOpen(true)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${current}`}
        accessibilityState={{ disabled }}
        className={`h-11 flex-row items-center justify-between rounded-full border border-gray-200 bg-white px-4 ${disabled ? "opacity-40" : "active:opacity-70"}`}
      >
        <Text numberOfLines={1} className="flex-1 text-sm font-semibold text-ink">
          {current}
        </Text>
        <ChevronDown size={16} color={COLORS.gray400} />
      </Pressable>
      <BottomSheet open={open} onClose={() => setOpen(false)} label={label}>
        <Text className="mb-2 text-base font-black text-ink">{label}</Text>
        {options.map((o) => {
          const on = o.value === value;
          return (
            <Pressable
              key={String(o.value)}
              onPress={() => {
                onChange(o.value);
                setOpen(false);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              className="h-12 flex-row items-center justify-between active:opacity-60"
            >
              <Text className={`text-[15px] ${on ? "font-bold text-brand" : "text-ink"}`}>{o.label}</Text>
              {on ? <Check size={18} color={COLORS.cta} /> : null}
            </Pressable>
          );
        })}
      </BottomSheet>
    </View>
  );
}
