import { useEffect, useRef } from "react";
import { BackHandler } from "react-native";

/** Android's back button goes to the step before, while there is one, instead of leaving the page. */
export function useStepBack(active: boolean, goBack: () => void) {
  const latest = useRef(goBack);
  useEffect(() => {
    latest.current = goBack;
  });
  useEffect(() => {
    if (!active) return;
    const press = BackHandler.addEventListener("hardwareBackPress", () => {
      latest.current();
      return true;
    });
    return () => press.remove();
  }, [active]);
}
