import { useCallback, useState } from "react";
import { RefreshControl } from "react-native";
import { AppHeader, Screen } from "@/shared/ui";
import HomeHero from "@/widgets/home/HomeHero";
import HomeShelves from "@/widgets/home/HomeShelves";
import LibrarianCta from "@/widgets/home/LibrarianCta";

export default function HomeScreen() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setRefreshKey((k) => k + 1);
  }, []);
  const onLoaded = useCallback(() => setRefreshing(false), []);

  return (
    <Screen
      header={<AppHeader />}
      contentClassName="pb-10"
      scrollProps={{ refreshControl: <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#16A34A" colors={["#16A34A"]} /> }}
    >
      <HomeHero />
      <LibrarianCta />
      <HomeShelves refreshKey={refreshKey} onLoaded={onLoaded} />
    </Screen>
  );
}
