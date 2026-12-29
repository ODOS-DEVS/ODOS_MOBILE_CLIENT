import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { createBlock, removeBlock, type Block, type BlockSource } from "@/services/safetyService";
import { useCallback, useState } from "react";

const reason = (error: unknown) =>
  error instanceof Error && error.message ? error.message : "That didn’t work. Please try again.";

/**
 * Blocks and unblocks, and says so. `onChange` gets the new block, or null once
 * it is lifted: reload the chat or the reviews there.
 */
export function useBlock(name: string, onChange?: (block: Block | null) => void) {
  const { accessToken } = useAuth();
  const { showSuccessToast } = useToast();
  const [busy, setBusy] = useState(false);
  // Shown where the button is: a sheet covers toasts.
  const [failed, setFailed] = useState("");

  const run = useCallback(
    async (work: () => Promise<Block | null>, done: string) => {
      setBusy(true);
      setFailed("");
      try {
        const block = await work();
        showSuccessToast(done);
        onChange?.(block);
        return true;
      } catch (error) {
        setFailed(reason(error));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [onChange, showSuccessToast],
  );

  const block = useCallback(
    (source: BlockSource, sourceId: string) =>
      run(() => createBlock(source, sourceId, accessToken), `You blocked ${name}`),
    [accessToken, name, run],
  );
  const unblock = useCallback(
    (blockId: string) => run(() => removeBlock(blockId, accessToken).then(() => null), `You unblocked ${name}`),
    [accessToken, name, run],
  );

  return { busy, failed, block, unblock };
}
