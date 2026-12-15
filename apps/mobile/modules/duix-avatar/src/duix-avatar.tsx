import { NativeModule, requireNativeView, requireOptionalNativeModule } from "expo";
import type { Ref } from "react";
import { Platform, type ViewProps } from "react-native";

export type DuixDeviceInfo = {
  sdkInt: number;
  abis: string[];
  totalMemoryBytes: number;
  availableMemoryBytes: number;
  socModel: string | null;
};

export type DuixDownloadProgress = {
  stage: "baseConfig" | "model";
  phase: "download" | "unzip";
  current: number;
  total: number;
};

export type DuixRenderStats = { fps: number; avgRenderMs: number };

type DuixAvatarEvents = {
  onDownloadProgress: (progress: DuixDownloadProgress) => void;
};

declare class DuixAvatarNativeModule extends NativeModule<DuixAvatarEvents> {
  getDeviceInfo(): DuixDeviceInfo;
  isBaseConfigReady(): boolean;
  isModelReady(modelUrl: string): boolean;
  ensureResources(baseConfigUrl: string, modelUrl: string): Promise<void>;
}

/** Methods available on a mounted `<DuixAvatarView ref>`. */
export type DuixAvatarViewRef = {
  /** Plays a local 16 kHz mono 16-bit WAV file and lip-syncs to it. */
  playWav(path: string): Promise<void>;
  startPush(): Promise<void>;
  /** Base64 chunk of 16 kHz mono 16-bit little-endian PCM. */
  pushPcm(base64: string): Promise<void>;
  stopPush(): Promise<void>;
  stopAudio(): Promise<boolean>;
  setVolume(volume: number): Promise<void>;
};

type NativeEvent<T> = { nativeEvent: T };

export type DuixAvatarViewProps = ViewProps & {
  ref?: Ref<DuixAvatarViewRef>;
  modelUrl?: string;
  onReady?: () => void;
  onError?: (event: NativeEvent<{ stage: "init" | "audio"; message: string }>) => void;
  onPlayStart?: () => void;
  onPlayEnd?: () => void;
  onRenderStats?: (event: NativeEvent<DuixRenderStats>) => void;
};

/**
 * Null on iOS/web (the SDK ships Android binaries only) and in Expo Go, which cannot load
 * custom native modules; a development build is required.
 */
export const DuixAvatar =
  Platform.OS === "android" ? requireOptionalNativeModule<DuixAvatarNativeModule>("DuixAvatar") : null;

const NativeView = DuixAvatar ? requireNativeView<DuixAvatarViewProps>("DuixAvatar") : null;

export function DuixAvatarView(props: DuixAvatarViewProps) {
  return NativeView ? <NativeView {...props} /> : null;
}

// Release assets published by duixcom/Duix-Mobile.
const RELEASES = "https://github.com/duixcom/Duix-Mobile/releases/download";
export const DUIX_BASE_CONFIG_URL = `${RELEASES}/v1.0.0/gj_dh_res.zip`;
export const DUIX_MODELS = {
  Emma: `${RELEASES}/v2.0.1/Emma.zip`,
  Kai: `${RELEASES}/v2.0.1/Kai.zip`,
  Leo: `${RELEASES}/v2.0.1/Leo.zip`,
  Lily: `${RELEASES}/v2.0.1/Lily.zip`,
  Oliver: `${RELEASES}/v2.0.1/Oliver.zip`,
  Sofia: `${RELEASES}/v2.0.1/Sofia.zip`,
} as const;

const GIB = 1024 ** 3;

export type DuixSupport = { supported: true } | { supported: false; reason: string };

/**
 * First-pass device filter based on the Duix-Mobile README (Android 10+, ARM, ~8 GB RAM
 * recommended). A render benchmark (`onRenderStats`) decides the final tier.
 */
export function checkDuixSupport(): DuixSupport {
  if (Platform.OS !== "android") return { supported: false, reason: "Only Android is supported." };
  if (!DuixAvatar) {
    return { supported: false, reason: "Run a development build; Expo Go has no avatar module." };
  }
  const info = DuixAvatar.getDeviceInfo();
  if (info.sdkInt < 29) return { supported: false, reason: "Android 10 or newer is required." };
  if (!info.abis.some((abi) => abi === "arm64-v8a" || abi === "armeabi-v7a")) {
    return { supported: false, reason: "An ARM processor is required." };
  }
  if (info.totalMemoryBytes < 6 * GIB) {
    return { supported: false, reason: "At least 6 GB of RAM is required." };
  }
  return { supported: true };
}
