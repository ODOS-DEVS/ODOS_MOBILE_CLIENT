import { ListRow, RowGroup } from "@/components/ui";
import type { AssistantReferenceContext } from "@/types/assistant";
import { assistantContextToParams } from "@/utils/assistantContext";
import { router } from "expo-router";
import React from "react";

/** Opens the assistant already knowing which product, store or basket is on screen. */
export default function AssistantEntryButton({
  screen,
  label = "Ask the ODOS Assistant",
  subtitle,
  compact = false,
  context = null,
}: {
  screen: string;
  label?: string;
  subtitle?: string;
  /** One line, without the explanation. */
  compact?: boolean;
  context?: AssistantReferenceContext | null;
}) {
  const store = context?.store_name;
  return (
    <RowGroup>
      <ListRow
        icon="sparkles"
        title={label}
        description={compact ? undefined : (subtitle ?? (store ? `Answers about ${store}` : "Delivery, vouchers and order help"))}
        onPress={() =>
          router.push({ pathname: "/(root)/screens/assistant", params: { screen, ...assistantContextToParams(context) } })
        }
      />
    </RowGroup>
  );
}
