import { createContext, useEffect, useState, type ComponentRef } from "react";
import { Keyboard, Platform, TextInput, type ScrollView } from "react-native";

export function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const ios = Platform.OS === "ios";
    const show = Keyboard.addListener(ios ? "keyboardWillShow" : "keyboardDidShow", () => setOpen(true));
    const hide = Keyboard.addListener(ios ? "keyboardWillHide" : "keyboardDidHide", () => setOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return open;
}

/** Called by a field when it takes the focus, so the form can bring it into view. */
export const KeepInView = createContext<() => void>(() => undefined);

/**
 * The keyboard shrinks a form after the field has focus, which can leave the
 * field behind the button on a small or sideways phone. `visible` is the height
 * the form's scroll has left.
 */
export function keepFieldInView(scroll: ComponentRef<typeof ScrollView> | null, visible: number) {
  const inner = scroll?.getInnerViewRef();
  if (!inner || visible <= 0) return;
  // The web version of TextInput only has the older name for this.
  const state = TextInput.State;
  const field = state.currentlyFocusedInput
    ? state.currentlyFocusedInput()
    : (state.currentlyFocusedField() as unknown as ReturnType<typeof state.currentlyFocusedInput>);
  field?.measureLayout(inner, (_x, y, _w, h) => {
    // Room for the label above it and the line of help below.
    scroll?.scrollTo({ y: Math.max(0, Math.min(y - 40, y + h + 34 - visible)), animated: false });
  });
}
