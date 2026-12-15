import { useRouter } from "expo-router";
import { FileQuestion } from "lucide-react-native";
import { AppHeader, EmptyState, Screen } from "@/shared/ui";

/** 존재하지 않는 주소로 들어왔을 때의 화면 */
export default function NotFoundScreen() {
  const router = useRouter();
  return (
    <Screen header={<AppHeader back title="페이지를 찾을 수 없어요" hideSearch />} scroll={false}>
      <EmptyState
        icon={FileQuestion}
        title="페이지를 찾을 수 없어요"
        description={"주소가 잘못되었거나 페이지가 옮겨졌을 수 있어요."}
        actionLabel="홈으로"
        onAction={() => router.replace("/")}
      />
    </Screen>
  );
}
