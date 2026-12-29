export type AssistantStreamHandlers = {
  /** Everything written so far. */
  onToken: (text: string) => void;
  onDone: (payload: unknown) => void;
  onError: (message: string) => void;
};

function readEvent(block: string, handlers: AssistantStreamHandlers) {
  let event = "message";
  let data = "";
  for (const line of block.split("\n")) {
    if (line.startsWith("event:")) event = line.slice(6).trim();
    else if (line.startsWith("data:")) data += line.slice(5).trim();
  }
  if (!data) return;
  const payload = JSON.parse(data) as Record<string, unknown>;
  if (event === "token") handlers.onToken(String(payload.text ?? ""));
  else if (event === "done") handlers.onDone(payload);
  else if (event === "error") handlers.onError(String(payload.detail ?? payload.message ?? ""));
}

/** Reads an answer as the server writes it. */
export async function consumeAssistantStream(response: Response, handlers: AssistantStreamHandlers): Promise<void> {
  const reader = response.body?.getReader?.();
  // A fetch that can't stream still has the whole answer once it ends.
  if (!reader) {
    for (const block of (await response.text()).split("\n\n")) readEvent(block.trim(), handlers);
    return;
  }
  const decoder = new TextDecoder();
  let waiting = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    waiting += decoder.decode(value, { stream: true });
    const blocks = waiting.split("\n\n");
    waiting = blocks.pop() ?? "";
    for (const block of blocks) readEvent(block.trim(), handlers);
  }
  if (waiting.trim()) readEvent(waiting.trim(), handlers);
}
