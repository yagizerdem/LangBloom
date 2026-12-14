import { Button } from "react-native";
import {
  SafeAreaView,
  SafeAreaProvider,
  SafeAreaInsetsContext,
  useSafeAreaInsets,
  SafeAreaContext,
} from "react-native-safe-area-context";

export default function HomeScreen() {
  return (
    <SafeAreaView>
      <Button title="test" onPress={() => {}} />
    </SafeAreaView>
  );
}
