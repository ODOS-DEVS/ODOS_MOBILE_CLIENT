import { ReportSheet } from "@/components/safety/ReportSheet";
import { useBlock } from "@/components/safety/useBlock";
import { BLOCK_EFFECT, reportWords } from "@/components/safety/words";
import { Button, IconButton, ListRow, Notice, Sheet, Txt } from "@/components/ui";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import type { Block, BlockSource, KnownAs } from "@/services/safetyService";
import React, { useState } from "react";
import type { StyleProp, ViewStyle } from "react-native";

/**
 * "Report" and "Block" for a chat or a review: the two places people are met.
 *
 * One sheet throughout. iOS drops a second one opened while the first is closing.
 */
export function SafetyMenu({
  target,
  targetId,
  name,
  knownAs,
  myBlockId,
  onBlockChange,
  style,
}: {
  target: BlockSource;
  targetId: string;
  /** Who would be blocked, as they are named here. */
  name: string;
  knownAs: KnownAs;
  /** Set when I already blocked them, which turns Block into Unblock. */
  myBlockId?: string | null;
  /** Reload the chat or the reviews. */
  onBlockChange?: (block: Block | null) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const [open, setOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [step, setStep] = useState<"menu" | "block">("menu");
  const { requireAuth } = useRequireAuth();
  const { busy, failed, block, unblock } = useBlock(name, onBlockChange);
  const close = () => setOpen(false);

  const start = () => {
    if (!requireAuth({ title: "Log in to report or block", message: "Both belong to your ODOS account." })) return;
    setStep("menu");
    setOpen(true);
  };

  const title = step === "block" ? `Block ${name}?` : name;

  return (
    <>
      <IconButton icon="ellipsis" label={`Report or block ${name}`} onPress={start} style={style} />
      <Sheet open={open} onClose={close} title={title}>
        {step === "block" ? (
          <>
            <Txt color="muted">{BLOCK_EFFECT[knownAs]}</Txt>
            {failed ? <Notice tone="danger" message={failed} /> : null}
            <Button
              label="Block"
              variant="danger"
              full
              loading={busy}
              onPress={async () => {
                if (await block(target, targetId)) close();
              }}
            />
            <Button label="Cancel" variant="outline" full disabled={busy} onPress={close} />
          </>
        ) : (
          <>
            <ListRow
              icon="flag"
              title={reportWords(target).title}
              onPress={() => {
                close();
                setReporting(true);
              }}
            />
            {myBlockId ? (
              <ListRow
                icon="ban"
                title={`Unblock ${name}`}
                disabled={busy}
                onPress={async () => {
                  if (await unblock(myBlockId)) close();
                }}
              />
            ) : (
              <ListRow icon="ban" title={`Block ${name}`} onPress={() => setStep("block")} />
            )}
            {failed && myBlockId ? <Notice tone="danger" message={failed} /> : null}
          </>
        )}
      </Sheet>
      <ReportSheet open={reporting} onClose={() => setReporting(false)} target={target} targetId={targetId} />
    </>
  );
}
