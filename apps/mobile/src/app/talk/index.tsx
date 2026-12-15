import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Asset } from "expo-asset";
import {
  checkDuixSupport,
  DUIX_BASE_CONFIG_URL,
  DUIX_MODELS,
  DuixAvatar,
  DuixAvatarView,
  type DuixAvatarViewRef,
  type DuixDownloadProgress,
  type DuixRenderStats,
} from "@modules/duix-avatar";

const MODEL_URL = DUIX_MODELS.Emma;
// 16 kHz mono 16-bit sample line used until the agent's voice is streamed in.
const SAMPLE_AUDIO = require("@/assets/audio/hello.wav");

type Status =
  | { kind: "unsupported"; reason: string }
  | { kind: "downloading"; progress: DuixDownloadProgress | null }
  | { kind: "loading" }
  | { kind: "ready" }
  | { kind: "error"; message: string };

export default function TalkScreen() {
  const [support] = useState(checkDuixSupport);
  const [status, setStatus] = useState<Status>(() =>
    support.supported
      ? { kind: "downloading", progress: null }
      : { kind: "unsupported", reason: support.reason },
  );
  const [speaking, setSpeaking] = useState(false);
  const [stats, setStats] = useState<DuixRenderStats | null>(null);
  const avatarRef = useRef<DuixAvatarViewRef>(null);

  useEffect(() => {
    if (!support.supported || !DuixAvatar) return;

    let cancelled = false;
    const subscription = DuixAvatar.addListener("onDownloadProgress", (progress) => {
      if (!cancelled) setStatus({ kind: "downloading", progress });
    });
    DuixAvatar.ensureResources(DUIX_BASE_CONFIG_URL, MODEL_URL)
      .then(() => !cancelled && setStatus({ kind: "loading" }))
      .catch((error: Error) => !cancelled && setStatus({ kind: "error", message: error.message }));

    return () => {
      cancelled = true;
      subscription.remove();
    };
  }, [support]);

  async function playSample() {
    const [asset] = await Asset.loadAsync(SAMPLE_AUDIO);
    if (asset?.localUri) await avatarRef.current?.playWav(asset.localUri);
  }

  const showAvatar = status.kind === "loading" || status.kind === "ready";

  return (
    <View className="flex-1 bg-white px-5 py-4 dark:bg-ink">
      <Text className="text-2xl font-semibold text-ink dark:text-white">Talk</Text>

      <View className="mt-4 flex-1 overflow-hidden rounded-3xl bg-slate-100 dark:bg-slate-800">
        {showAvatar && (
          <DuixAvatarView
            ref={avatarRef}
            modelUrl={MODEL_URL}
            style={{ flex: 1 }}
            onReady={() => setStatus({ kind: "ready" })}
            onError={({ nativeEvent }) =>
              setStatus({ kind: "error", message: `${nativeEvent.stage}: ${nativeEvent.message}` })
            }
            onPlayStart={() => setSpeaking(true)}
            onPlayEnd={() => setSpeaking(false)}
            onRenderStats={({ nativeEvent }) => setStats(nativeEvent)}
          />
        )}
        {status.kind !== "ready" && (
          <View className="absolute inset-0 items-center justify-center px-8">
            <StatusMessage status={status} />
          </View>
        )}
        {stats && (
          <Text className="absolute right-3 top-3 rounded-full bg-black/50 px-2 py-1 text-xs text-white">
            {stats.fps.toFixed(0)} fps · {stats.avgRenderMs.toFixed(0)} ms
          </Text>
        )}
      </View>

      <Pressable
        accessibilityRole="button"
        disabled={status.kind !== "ready" || speaking}
        onPress={playSample}
        className="mt-4 items-center rounded-2xl bg-petal py-4 disabled:opacity-40"
      >
        <Text className="text-base font-semibold text-white">
          {speaking ? "Speaking…" : "Play sample line"}
        </Text>
      </Pressable>
    </View>
  );
}

function StatusMessage({ status }: { status: Status }) {
  switch (status.kind) {
    case "loading":
      return <ActivityIndicator />;
    case "unsupported":
      return (
        <Text className="text-center text-slate-500 dark:text-slate-300">
          The avatar is not available on this device. {status.reason}
        </Text>
      );
    case "downloading": {
      const { progress } = status;
      const percent =
        progress && progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0;
      const label = progress?.stage === "model" ? "Downloading avatar" : "Downloading avatar engine";
      return (
        <View className="items-center gap-2">
          <ActivityIndicator />
          <Text className="text-center text-slate-500 dark:text-slate-300">
            {progress?.phase === "unzip" ? "Preparing" : label}… {percent}%
          </Text>
        </View>
      );
    }
    case "error":
      return <Text className="text-center text-petal">{status.message}</Text>;
    case "ready":
      return null;
  }
}
