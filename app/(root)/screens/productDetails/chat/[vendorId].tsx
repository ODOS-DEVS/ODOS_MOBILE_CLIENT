import { Conversation, ConversationFrame, ConversationHeader } from "@/components/chat/Conversation";
import { SignInState } from "@/components/orders/SignInState";
import { BlockedLine, SafetyMenu } from "@/components/safety";
import { Icon, Media, Press, ScreenHeader, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useChat } from "@/context/ChatContext";
import { useTheme } from "@/context/ThemeContext";
import { useConversation } from "@/hooks/useConversation";
import type { ChatThread } from "@/types/chat";
import { goBackOr } from "@/utils/navigation";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback } from "react";
import { StyleSheet, View } from "react-native";

const SHOP_REPLIES = [
  "Yes, it’s in stock.",
  "You can order now and we’ll prepare it.",
  "Sorry, this is out of stock right now.",
  "Thanks for writing. How can I help?",
];

const PROVIDER_REPLIES = [
  "Yes, I can do that day.",
  "Please send a photo of the job.",
  "What time suits you?",
  "Thanks for writing. How can I help?",
];

/** Ways to start, for someone who only wants to know one thing. */
const FIRST_WORDS = {
  product: ["Is this still available?", "What’s your best price?", "How soon can I get it?"],
  service: ["When are you free?", "What does the price cover?", "Do you come to me?"],
  shop: ["Are you open today?", "Do you deliver to me?", "What’s new in the shop?"],
} as const;

type Params = {
  /** The store's id. */
  vendorId?: string;
  vendorName?: string;
  /** "vendor" when the shop is the one answering. */
  viewer?: string;
  threadId?: string;
  productId?: string;
  productTitle?: string;
  productImageUrl?: string;
  serviceId?: string;
};

/** A shopper and a shop talking. */
export default function StoreChatScreen() {
  const params = useLocalSearchParams<Params>();
  const { user, isHydrating } = useAuth();
  const { ensureThread, loadCustomerThreads, loadVendorThreads } = useChat();
  const { colors } = useTheme();
  const selling = params.viewer === "vendor";
  const { vendorId: storeId, productId, productTitle, productImageUrl, serviceId } = params;

  const start = useCallback(
    () => ensureThread({ storeId: storeId!, productId, productTitle, productImageUrl, serviceId }),
    [ensureThread, productId, productImageUrl, productTitle, serviceId, storeId],
  );
  const conversation = useConversation({
    threadId: params.threadId,
    scope: selling ? "vendor" : "customer",
    // A shop answers; it never opens a conversation with itself.
    start: storeId && !selling ? start : null,
  });
  const { thread } = conversation;

  const back = () => goBackOr(router, { fallback: selling ? "/vendor/chats" : "/(root)/screens/profileScreens/Account/Chats" });

  if (!user && !isHydrating) {
    return (
      <View style={[styles.fill, { backgroundColor: colors.background }]}>
        <ScreenHeader title={params.vendorName ?? "Messages"} onBack={back} />
        <SignInState icon="message-circle" title="Log in to message this shop" message="Your conversations stay in your account, so you can pick them up on any phone." />
      </View>
    );
  }

  const reload = () => void (selling ? loadVendorThreads : loadCustomerThreads)({ silent: true });
  const store = thread?.store;
  const name = (selling ? thread?.counterpart.name : store?.title) || params.vendorName || (selling ? "Shopper" : "Shop");

  return (
    <ConversationFrame>
      <ConversationHeader
        onBack={back}
        face={{
          name,
          photo: selling ? thread?.counterpart.avatarUrl : store?.imageUrl,
          detail: selling ? (store?.title ? `Answering as ${store.title}` : undefined) : store ? "Visit shop" : undefined,
          onPress: !selling && store ? () => router.push({ pathname: "/(root)/screens/stores/[id]", params: { id: store.id } }) : undefined,
          onPressLabel: `Visit ${name}`,
        }}
        actions={
          thread ? (
            <SafetyMenu
              target="chat_thread"
              targetId={thread.id}
              name={name}
              knownAs={selling ? "shopper" : "shop"}
              myBlockId={thread.myBlockId}
              onBlockChange={reload}
            />
          ) : null
        }
      />
      <About thread={thread} />
      <Conversation
        canReport
        conversation={conversation}
        placeholder="Write a message"
        empty={
          selling
            ? { title: "No messages yet", message: "What this shopper writes will show here." }
            : { title: "Start a conversation", message: `Ask ${name} about stock, sizes or delivery. The answer comes back here.` }
        }
        replies={selling ? (thread?.service ? PROVIDER_REPLIES : SHOP_REPLIES) : conversation.messages.length ? undefined : FIRST_WORDS[serviceId || thread?.service ? "service" : productId || thread?.product ? "product" : "shop"]}
        blocked={
          thread && !thread.canMessage ? (
            <BlockedLine name={name} myBlockId={thread.myBlockId} onBlockChange={reload} />
          ) : undefined
        }
      />
    </ConversationFrame>
  );
}

/** The listing someone asked from, one tap away. */
function About({ thread }: { thread: ChatThread | undefined }) {
  const { colors } = useTheme();
  const service = thread?.service?.title ? thread.service : null;
  const item = service ?? (thread?.product?.title ? thread.product : null);
  if (!item?.title) return null;
  const { id } = item;
  const open = id
    ? () =>
        router.push(
          service
            ? { pathname: "/(root)/screens/services/[serviceId]", params: { serviceId: id } }
            : { pathname: "/(root)/screens/[id]", params: { id } },
        )
    : undefined;
  const look = [styles.about, { borderColor: colors.line }];
  const about = (
    <>
      <Media source={item.imageUrl} name={item.title} width={40} style={styles.photo} />
      <View style={styles.words}>
        <Txt variant="caption" color="muted">
          {service ? "About this service" : "About this product"}
        </Txt>
        <Txt variant="label" numberOfLines={1}>
          {item.title}
        </Txt>
      </View>
      {open ? <Icon name="chevron-right" size={18} color={colors.muted} /> : null}
    </>
  );
  return open ? (
    <Press sink={0.99} onPress={open} style={look}>
      {about}
    </Press>
  ) : (
    <View style={look}>{about}</View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  about: { flexDirection: "row", alignItems: "center", gap: 10, marginHorizontal: 16, marginBottom: 4, padding: 8, paddingRight: 12, borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous" },
  photo: { width: 40, height: 40, borderRadius: radius.md },
  words: { flex: 1, minWidth: 0 },
});
