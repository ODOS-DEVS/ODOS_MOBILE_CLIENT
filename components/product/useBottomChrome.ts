import { useAppChromeStore } from "@/stores/appChromeStore";
import { useFocusEffect } from "expo-router";
import { useCallback } from "react";

/** Lifts the floating chat button clear of this screen's own bottom bar while the screen is showing. */
export function useBottomChrome(height: number) {
  useFocusEffect(
    useCallback(() => {
      if (!height) return;
      const { tabBarHeight, setTabBarHeight } = useAppChromeStore.getState();
      setTabBarHeight(height);
      return () => setTabBarHeight(tabBarHeight);
    }, [height]),
  );
}
