import { ThreadList } from "@/components/chat/ThreadList";
import { IconButton } from "@/components/ui";
import { SellerScreen } from "@/components/vendor/SellerScreen";
import { useChat } from "@/context/ChatContext";
import { useRequireVendor } from "@/hooks/useRequireVendor";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useRef } from "react";

const messageOdos = () =>
  router.push({ pathname: "/screens/support/chat", params: { subject: "Seller operations support", fallback: "/vendor/chats" } } as never);

export default function VendorChatsScreen() {
  const { hasVendorAccess } = useRequireVendor();
  const { isLoadingVendorThreads, loadVendorThreads, threadsLoadError, vendorThreads } = useChat();
  const has = useRef(false);
  useEffect(() => {
    has.current = vendorThreads.length > 0;
  });

  useFocusEffect(
    useCallback(() => {
      if (hasVendorAccess) void loadVendorThreads({ silent: has.current });
    }, [hasVendorAccess, loadVendorThreads]),
  );

  return (
    <SellerScreen title="Messages" actions={<IconButton icon="headphones" label="Message ODOS" onPress={messageOdos} />}>
      <ThreadList
        selling
        threads={vendorThreads}
        loading={isLoadingVendorThreads}
        failed={Boolean(threadsLoadError)}
        onReload={() => loadVendorThreads()}
        empty={{
          icon: "message-circle",
          title: "No messages yet",
          message: "When shoppers message your store, the conversation appears here.",
          action: { label: "Message ODOS", onPress: messageOdos },
        }}
      />
    </SellerScreen>
  );
}
