import { Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

export interface DonutSegment {
  key: string;
  value: number;
  color: string;
}

interface DonutProps {
  segments: DonutSegment[];
  size?: number;
  strokeWidth?: number;
  /** 가운데 위·아래 글자(예: "2026년", "12권") */
  topText?: string;
  bottomText?: string;
  accessibilityLabel: string;
}

/** 분야 분포 도넛(Figma A-2-1). react-native-svg의 원 둘레를 값 비율로 나눠 칠한다. */
export default function Donut({ segments, size = 124, strokeWidth = 18, topText, bottomText, accessibilityLabel }: DonutProps) {
  const center = size / 2;
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const arcs = segments.reduce<{ seg: DonutSegment; len: number; offset: number }[]>((acc, seg) => {
    const prev = acc[acc.length - 1];
    acc.push({ seg, len: total > 0 ? (seg.value / total) * circumference : 0, offset: prev ? prev.offset + prev.len : 0 });
    return acc;
  }, []);

  return (
    <View style={{ width: size, height: size }} accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Circle cx={center} cy={center} r={r} stroke="#F3F4F6" strokeWidth={strokeWidth} fill="none" />
        {arcs.map(({ seg, len, offset }) => (
          <Circle
            key={seg.key}
            cx={center}
            cy={center}
            r={r}
            stroke={seg.color}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={`${len} ${circumference - len}`}
            strokeDashoffset={-offset}
            rotation={-90}
            origin={`${center}, ${center}`}
          />
        ))}
      </Svg>
      <View className="absolute inset-0 items-center justify-center" pointerEvents="none">
        {topText ? <Text className="text-[11px] text-gray-400">{topText}</Text> : null}
        {bottomText ? <Text className="text-lg font-black text-ink">{bottomText}</Text> : null}
      </View>
    </View>
  );
}
