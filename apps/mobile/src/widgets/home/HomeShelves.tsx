import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { BookShelf } from "@/shared/ui";
import { type MockShelf } from "@/shared/mock";
import { catalog } from "@/shared/api";

export interface HomeShelvesProps {
  /** 바뀌면 다시 불러온다 (당겨서 새로고침) */
  refreshKey?: number;
  onLoaded?: () => void;
}

/** 홈 책장 묶음. 로딩 중에는 각 선반이 스켈레톤을 그린다. */
export default function HomeShelves({ refreshKey = 0, onLoaded }: HomeShelvesProps) {
  const [shelves, setShelves] = useState<MockShelf[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    let alive = true;
    catalog
      .homeShelves()
      .then((s) => alive && (setShelves(s), setFailed(false)))
      .catch(() => alive && setFailed(true))
      .finally(() => alive && onLoaded?.());
    return () => {
      alive = false;
    };
  }, [onLoaded]);

  useEffect(() => load(), [load, refreshKey]);

  if (failed) return null; // 웹과 동일: 불러오지 못하면 섹션을 숨긴다
  if (!shelves) {
    return (
      <View>
        <BookShelf title="지금 많이 읽는 책" books={null} />
        <BookShelf title="새로 나온 책" books={null} />
      </View>
    );
  }
  return (
    <View>
      {shelves.map((s) => (
        <BookShelf key={s.key} title={s.title} books={s.books} />
      ))}
    </View>
  );
}
