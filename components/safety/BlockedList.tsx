import { useBlock } from "@/components/safety/useBlock";
import { Button, EmptyState, ErrorState, ListRow, RowSkeleton } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { fetchBlocks, type Block, type KnownAs } from "@/services/safetyService";
import React, { useCallback, useEffect, useState } from "react";
import { View } from "react-native";

const MET: Record<KnownAs, string> = { shop: "Shop", shopper: "Shopper", reviewer: "Wrote a review" };

function BlockedRow({ block, divider, onGone }: { block: Block; divider: boolean; onGone: () => void }) {
  const { busy, failed, unblock } = useBlock(block.name, onGone);
  return (
    <ListRow
      title={block.name}
      description={failed || MET[block.knownAs]}
      divider={divider}
      trailing={
        <Button
          label="Unblock"
          accessibilityLabel={`Unblock ${block.name}`}
          variant="outline"
          size="sm"
          loading={busy}
          onPress={() => void unblock(block.id)}
        />
      }
    />
  );
}

/** Everyone I blocked. A blocked reviewer disappears from the page, so this is the way back. */
export function BlockedList() {
  const { accessToken } = useAuth();
  const [blocks, setBlocks] = useState<Block[] | null>(null);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(
    () =>
      fetchBlocks(accessToken).then((rows) => {
        setBlocks(rows);
        setError(null);
      }, setError),
    [accessToken],
  );

  useEffect(() => {
    void load();
  }, [load]);

  if (error) return <ErrorState error={error} onRetry={() => void load()} compact />;
  if (!blocks) return <RowSkeleton />;
  if (blocks.length === 0) {
    return (
      <EmptyState
        icon="ban"
        title="You haven’t blocked anyone"
        message="You can block someone from a chat, or from a review they wrote."
        compact
      />
    );
  }
  return (
    <View>
      {blocks.map((block, index) => (
        <BlockedRow
          key={block.id}
          block={block}
          divider={index < blocks.length - 1}
          onGone={() => setBlocks((rows) => rows?.filter((row) => row.id !== block.id) ?? null)}
        />
      ))}
    </View>
  );
}
