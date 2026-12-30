import { PHOTO_HEADER } from "@/components/catalog/PhotoHeader";
import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, type FlatList, type LayoutChangeEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Tabs part way down a list, which stay under the floating bar once they have been passed. */
export function usePinnedTabs<T>() {
  const { top } = useSafeAreaInsets();
  /** The height of the floating bar, which covers the top of the page. */
  const covered = top + PHOTO_HEADER;
  const [scrollY] = useState(() => new Animated.Value(0));
  const listRef = useRef<FlatList<T>>(null);
  const tabsAt = useRef(Infinity);
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    const id = scrollY.addListener(({ value }) => setPinned(value >= tabsAt.current - covered));
    return () => scrollY.removeListener(id);
  }, [covered, scrollY]);

  const onTabsLayout = useCallback((event: LayoutChangeEvent) => {
    tabsAt.current = event.nativeEvent.layout.y;
  }, []);
  /** Brings the start of what is under the tabs into view. */
  const toTabs = useCallback(
    (animated: boolean) => listRef.current?.scrollToOffset({ offset: Math.max(0, tabsAt.current - covered), animated }),
    [covered],
  );
  return { scrollY, listRef, covered, pinned, onTabsLayout, toTabs };
}
