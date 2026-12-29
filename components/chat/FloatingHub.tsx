import { ThreadRow } from "@/components/chat/ThreadRow";
import { openThread } from "@/components/chat/ThreadList";
import { Button, CountBadge, EmptyState, Icon, Press, Sheet, Txt, duration, ease, haptic, useReducedMotion, type IconName } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useChatInbox, useChatInboxSync } from "@/hooks/useChatInbox";
import { useAppChromeStore } from "@/stores/appChromeStore";
import type { ChatThread } from "@/types/chat";
import { assistantContextToParams, buildStoreAssistantContext, extractStoreIdFromPath } from "@/utils/assistantContext";
import { deriveAssistantScreen } from "@/utils/assistantQuickPrompts";
import { openSignInFromApp } from "@/utils/authNavigation";
import { hubIsHidden } from "@/utils/hubVisibility";
import { router, usePathname, useSegments } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { Animated, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SIZE = 52;
const SHOWN = 20;

/**
 * One button for the two things that follow people around the app: their
 * messages and the assistant. Unread answers are counted on it, so a reply is
 * visible from any screen. A shop has no assistant, so there it opens messages.
 */
export default function FloatingHub() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { user } = useAuth();
  const reduced = useReducedMotion();
  useChatInboxSync();
  const { threads, unreadCount, isSelling } = useChatInbox();
  const tabBarHeight = useAppChromeStore((state) => state.tabBarHeight);
  // Kept with the screen it was opened on, so another screen starts folded.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (next: boolean) => setOpenOn(next ? pathname : null);
  const [inbox, setInbox] = useState(false);
  const [fan] = useState(() => new Animated.Value(0));
  const segments = useSegments();
  const quiet = hubIsHidden(pathname, segments);

  useEffect(() => {
    Animated.timing(fan, { toValue: open ? 1 : 0, duration: reduced ? 0 : duration.change, easing: ease.snap, useNativeDriver: true }).start();
  }, [fan, open, reduced]);

  const recent = useMemo(
    () => [...threads].sort((a, b) => Number(b.unreadCount > 0) - Number(a.unreadCount > 0)).slice(0, SHOWN),
    [threads],
  );

  if (quiet) return null;

  const openAssistant = () => {
    setOpen(false);
    const store = buildStoreAssistantContext({ storeId: extractStoreIdFromPath(pathname) });
    router.push({
      pathname: "/(root)/screens/assistant",
      params: { screen: deriveAssistantScreen(pathname), ...assistantContextToParams(store) },
    });
  };
  const openMessages = () => {
    setOpen(false);
    if (user) setInbox(true);
    else openSignInFromApp(router);
  };
  const seeAll = () => {
    setInbox(false);
    router.push(isSelling ? "/vendor/chats" : "/(root)/screens/profileScreens/Account/Chats");
  };
  const messagesLabel = unreadCount ? `Messages, ${unreadCount} unread` : "Messages";

  return (
    <>
      {open ? <Pressable style={[StyleSheet.absoluteFill, styles.behind]} accessibilityLabel="Close" onPress={() => setOpen(false)} /> : null}
      <View style={[styles.wrap, { bottom: (tabBarHeight || insets.bottom) + 12 }]} pointerEvents="box-none">
        {isSelling || !open ? null : (
          <Animated.View
            style={[styles.options, { opacity: fan, transform: [{ translateY: fan.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }]}
          >
            <Option icon="sparkles" label="Ask ODOS" hint="Ask ODOS. Find things, track orders" onPress={openAssistant} />
            <Option icon="message-circle" label="Messages" hint={messagesLabel} count={unreadCount} onPress={openMessages} />
          </Animated.View>
        )}
        <Press
          onPress={() => {
            haptic.tap();
            if (isSelling) openMessages();
            else setOpen(!open);
          }}
          accessibilityLabel={isSelling ? messagesLabel : open ? "Close" : `Messages and assistant${unreadCount ? `, ${unreadCount} unread` : ""}`}
          accessibilityState={isSelling ? undefined : { expanded: open }}
          style={[styles.button, { backgroundColor: colors.foreground }]}
        >
          <Icon name={open ? "x" : "message-circle"} size={22} color={colors.background} />
          {open ? null : <CountBadge count={unreadCount} style={styles.count} />}
        </Press>
      </View>

      <Sheet
        open={inbox}
        onClose={() => setInbox(false)}
        title={isSelling ? "Shopper messages" : "Messages"}
        description={unreadCount ? `${unreadCount} unread` : undefined}
        footer={threads.length ? <Button label="See all messages" variant="outline" full onPress={seeAll} /> : undefined}
      >
        {recent.length ? (
          <View>
            {recent.map((thread: ChatThread, index) => (
              <ThreadRow
                key={thread.id}
                thread={thread}
                selling={isSelling}
                divider={index < recent.length - 1}
                onPress={() => {
                  setInbox(false);
                  openThread(thread, isSelling);
                }}
              />
            ))}
          </View>
        ) : (
          <EmptyState
            compact
            icon="message-circle"
            title="No messages yet"
            message={isSelling ? "When a shopper writes to your store, it shows here." : "Ask a store about a product and the conversation stays here."}
          />
        )}
      </Sheet>
    </>
  );
}

function Option({ icon, label, hint, count = 0, onPress }: { icon: IconName; label: string; hint?: string; count?: number; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Press onPress={onPress} accessibilityLabel={hint ?? label} style={[styles.option, { backgroundColor: colors.surface, borderColor: colors.line }]}>
      <Icon name={icon} size={18} color={colors.foreground} />
      <Txt variant="label">{label}</Txt>
      <CountBadge count={count} />
    </Press>
  );
}

const lifted = { boxShadow: "0 4px 14px rgba(22,20,15,0.18)" };

const styles = StyleSheet.create({
  behind: { zIndex: 44 },
  wrap: { position: "absolute", right: 16, zIndex: 45, alignItems: "flex-end", gap: 10 },
  options: { alignItems: "flex-end", gap: 8 },
  option: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, paddingHorizontal: 18, borderRadius: radius.full, borderWidth: 1, ...lifted },
  button: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: "center", justifyContent: "center", ...lifted },
  count: { position: "absolute", top: -2, right: -2 },
});
