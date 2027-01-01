import { TextField } from "@/components/ui";
import { editCedis, parseCedis } from "@/utils/priceInput";
import React, { useState } from "react";

type Props = Omit<React.ComponentProps<typeof TextField>, "value" | "onChangeText" | "keyboardType" | "prefix"> & {
  /** The amount as typed, such as "1,500.50". */
  value: string;
  onChangeText: (text: string) => void;
};

/** An amount in cedis and pesewas. It keeps what was typed and says why a key was refused. */
export function CedisField({ value, onChangeText, errorMessage, onBlur, ...rest }: Props) {
  const [refusal, setRefusal] = useState<string | null>(null);
  const [left, setLeft] = useState(false);
  return (
    <TextField
      {...rest}
      value={value}
      prefix="GH₵"
      keyboardType="decimal-pad"
      onChangeText={(raw) => {
        const edit = editCedis(value, raw);
        setRefusal(edit.notice);
        if (edit.value !== value) onChangeText(edit.value);
      }}
      onBlur={(event) => {
        setLeft(true);
        setRefusal(null);
        onBlur?.(event);
      }}
      errorMessage={errorMessage ?? refusal ?? (left ? (parseCedis(value).problem ?? undefined) : undefined)}
    />
  );
}
