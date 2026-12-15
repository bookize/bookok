import { Pressable, Text } from "react-native";

interface Props {
  label: string;
  selected: boolean;
  onPress: () => void;
  role?: "radio" | "checkbox";
}

/** 선택 칩 (44px 터치 영역) */
export default function Chip({ label, selected, onPress, role = "checkbox" }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={role}
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      className={`min-h-[44px] px-4 rounded-full border items-center justify-center active:opacity-80 ${
        selected ? "bg-cta/10 border-cta" : "bg-white border-[#E5E7EB]"
      }`}
    >
      <Text className={`text-sm ${selected ? "font-bold text-[#15803D]" : "font-medium text-ink"}`}>{label}</Text>
    </Pressable>
  );
}
