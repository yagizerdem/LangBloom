import { Pressable, Text, View } from "react-native";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { useRouter, usePathname, type Href } from "expo-router";

type Tab = {
  label: string;
  href: Href & string;
  icon: SymbolViewProps["name"];
  activeIcon: SymbolViewProps["name"];
};

const TABS: Tab[] = [
  {
    label: "Home",
    href: "/",
    icon: { ios: "house", android: "home", web: "home" },
    activeIcon: { ios: "house.fill", android: "home", web: "home" },
  },
  {
    label: "Talk",
    href: "/talk",
    icon: { ios: "mic", android: "mic", web: "mic" },
    activeIcon: { ios: "mic.fill", android: "mic", web: "mic" },
  },
  {
    label: "Words",
    href: "/words",
    icon: { ios: "book.closed", android: "menu_book", web: "menu_book" },
    activeIcon: {
      ios: "book.closed.fill",
      android: "menu_book",
      web: "menu_book",
    },
  },
  {
    label: "Profile",
    href: "/profile",
    icon: { ios: "person", android: "person", web: "person" },
    activeIcon: { ios: "person.fill", android: "person", web: "person" },
  },
];

const ACTIVE_COLOR = "#E4577E"; // petal
const INACTIVE_COLOR = "#94A3B8"; // slate-400, readable on both themes

// Home only matches the root; other tabs also stay selected on their sub-pages (e.g. /profile/settings).
function isTabActive(href: string, pathname: string) {
  return href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`);
}

export function AppFooter() {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <View
      accessibilityRole="tablist"
      className="flex-row border-t border-slate-100 bg-white px-2 pb-1 pt-2 dark:border-slate-800 dark:bg-ink"
    >
      {TABS.map((tab) => {
        const selected = isTabActive(tab.href, pathname);
        return (
          <Pressable
            key={tab.href}
            onPress={() => {
              if (!selected) router.push(tab.href);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={tab.label}
            className="flex-1 items-center gap-1 py-1 active:opacity-70"
          >
            <View
              className={`h-1 w-5 rounded-full ${selected ? "bg-petal" : "bg-transparent"}`}
            />
            <SymbolView
              name={selected ? tab.activeIcon : tab.icon}
              size={24}
              tintColor={selected ? ACTIVE_COLOR : INACTIVE_COLOR}
            />
            <Text
              className={`text-xs ${
                selected ? "font-semibold text-petal" : "text-slate-400"
              }`}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
