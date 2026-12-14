import "../global.css";
import { Slot } from "expo-router";
import { View, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function RootLayout() {
  return (
    <SafeAreaView>
      <View className="w-screen h-screen flex flex-col">
        <Text>Header</Text>
        <Slot />
        <Text>Footer</Text>
      </View>
    </SafeAreaView>
  );
}
