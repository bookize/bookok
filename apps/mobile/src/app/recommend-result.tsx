import { AppHeader, Screen } from "@/shared/ui";
import ResultView from "@/features/recommend/ResultView";

export default function RecommendResultScreen() {
  return (
    <Screen header={<AppHeader back title="추천 결과" hideSearch />}>
      <ResultView />
    </Screen>
  );
}
