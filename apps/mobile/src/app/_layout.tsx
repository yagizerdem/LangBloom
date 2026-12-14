import "../global.css";
import { Slot } from "expo-router";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppHeader } from "@/components/app-header";
import { AppFooter } from "@/components/app-footer";

export default function RootLayout() {
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View className="flex-1">
        {/* Sample values until profile and progress come from the API. */}
        <AppHeader
          userName="Yağız"
          minutesToday={12}
          dailyGoalMinutes={20}
          onPressProfile={() => {}}
        />
        <View className="flex flex-1">
          <Slot />
        </View>
        <AppFooter />
      </View>
    </SafeAreaView>
  );
}
