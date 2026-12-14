import { Pressable, Text, View } from "react-native";

type AppHeaderProps = {
  userName: string;
  minutesToday: number;
  dailyGoalMinutes: number;
  onPressProfile: () => void;
};

export function AppHeader({
  userName,
  minutesToday,
  dailyGoalMinutes,
  onPressProfile,
}: AppHeaderProps) {
  const progress =
    dailyGoalMinutes > 0 ? Math.min(minutesToday / dailyGoalMinutes, 1) : 0;

  return (
    <View className="flex-row items-center gap-4 bg-white px-5 py-3 dark:bg-ink">
      <View className="flex-1">
        <Text
          className="text-xl font-semibold text-ink dark:text-white"
          numberOfLines={1}
        >
          Hi, {userName}
        </Text>
        <Text className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          {progress >= 1
            ? "Daily goal reached"
            : `${minutesToday} of ${dailyGoalMinutes} min spoken today`}
        </Text>
      </View>

      <Bloom progress={progress} />

      <Pressable
        onPress={onPressProfile}
        accessibilityRole="button"
        accessibilityLabel="Open profile"
        hitSlop={8}
        className="h-10 w-10 items-center justify-center rounded-full bg-slate-100 active:opacity-70 dark:bg-slate-800"
      >
        <Text className="text-base font-semibold text-ink dark:text-white">
          {userName.charAt(0).toUpperCase()}
        </Text>
      </Pressable>
    </View>
  );
}

const PETALS = 5;
const SIZE = 40;
const PETAL_W = 11;
const PETAL_H = 15;

function Bloom({ progress }: { progress: number }) {
  const filled = Math.floor(progress * PETALS);
  const complete = progress >= 1;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Daily speaking goal"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
      style={{ width: SIZE, height: SIZE }}
    >
      {Array.from({ length: PETALS }, (_, i) => (
        <View
          key={i}
          className={i < filled ? "bg-petal" : "bg-slate-200 dark:bg-slate-700"}
          style={{
            position: "absolute",
            left: (SIZE - PETAL_W) / 2,
            top: (SIZE - PETAL_H) / 2,
            width: PETAL_W,
            height: PETAL_H,
            borderRadius: PETAL_W / 2,
            transform: [
              { rotate: `${(360 / PETALS) * i}deg` },
              { translateY: -PETAL_H / 2 },
            ],
          }}
        />
      ))}
      <View
        className={
          complete
            ? "bg-leaf"
            : "border-2 border-white bg-slate-300 dark:border-ink dark:bg-slate-600"
        }
        style={{
          position: "absolute",
          left: SIZE / 2 - 6,
          top: SIZE / 2 - 6,
          width: 12,
          height: 12,
          borderRadius: 6,
        }}
      />
    </View>
  );
}
