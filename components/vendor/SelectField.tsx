import { Icon, Press, Sheet, TextField, Txt, haptic } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React, { useMemo, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";

export type SelectOption = { value: string; label: string; description?: string };

/** A choice from a list. Past a screenful it gets a search box. */
export function SelectField({
  label,
  hint,
  value,
  placeholder,
  options,
  onChange,
  errorMessage,
  helperText,
  disabled = false,
  allowCustom = false,
  emptyMessage = "Nothing matches.",
  loading = false,
}: {
  label: string;
  hint?: string;
  value: string;
  placeholder: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  errorMessage?: string;
  helperText?: string;
  disabled?: boolean;
  /** Offers what was typed when it isn't listed. No list of towns is ever complete. */
  allowCustom?: boolean;
  emptyMessage?: string;
  loading?: boolean;
}) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const chosen = options.find((option) => option.value === value);
  const typed = query.trim();

  const shown = useMemo(() => {
    const words = typed.toLowerCase();
    const found = words ? options.filter((option) => option.label.toLowerCase().includes(words)) : options;
    const listed = options.some((option) => option.label.toLowerCase() === words);
    return allowCustom && typed.length > 1 && !listed ? [{ value: typed, label: `Use “${typed}”` }, ...found] : found;
  }, [allowCustom, options, typed]);

  const choose = (next: string) => {
    haptic.tap();
    onChange(next);
    setOpen(false);
    setQuery("");
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.label}>
        <Txt variant="label">{label}</Txt>
        {hint ? (
          <Txt variant="small" color="muted">
            {hint}
          </Txt>
        ) : null}
      </View>
      <Press
        onPress={() => setOpen(true)}
        disabled={disabled}
        sink={0.99}
        accessibilityLabel={`${label}, ${chosen?.label ?? (value || placeholder)}`}
        accessibilityHint="Opens a list"
        style={[styles.box, { backgroundColor: colors.surface, borderColor: errorMessage ? colors.danger : colors.line }]}
      >
        <Txt color={value ? "foreground" : "muted"} numberOfLines={1} style={styles.value}>
          {chosen?.label ?? (value || placeholder)}
        </Txt>
        <Icon name="chevron-down" size={18} color={colors.muted} />
      </Press>
      {errorMessage || helperText ? (
        <Txt variant="small" color={errorMessage ? "danger" : "muted"} accessibilityLiveRegion="polite">
          {errorMessage ?? helperText}
        </Txt>
      ) : null}

      <Sheet open={open} onClose={() => setOpen(false)} title={label} scroll={false}>
        {options.length > 8 || allowCustom ? (
          <View style={styles.search}>
            <TextField
              label="Search"
              icon="search"
              value={query}
              onChangeText={setQuery}
              autoCorrect={false}
              placeholder={allowCustom ? "Search, or type your own" : "Search"}
              containerStyle={styles.flush}
            />
          </View>
        ) : null}
        <FlatList
          data={shown}
          keyExtractor={(option) => option.value || "none"}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={20}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <Txt color="muted" align="center" style={styles.empty}>
              {loading ? "Loading" : emptyMessage}
            </Txt>
          }
          renderItem={({ item }) => {
            const selected = item.value === value;
            return (
              <Press
                onPress={() => choose(item.value)}
                sink={0.99}
                accessibilityLabel={item.label}
                accessibilityState={{ selected }}
                style={styles.option}
              >
                <View style={styles.value}>
                  <Txt weight={selected ? "semibold" : "regular"}>{item.label}</Txt>
                  {item.description ? (
                    <Txt variant="small" color="muted">
                      {item.description}
                    </Txt>
                  ) : null}
                </View>
                {selected ? <Icon name="check" size={20} color={colors.accentInk} /> : null}
              </Press>
            );
          }}
        />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6, marginBottom: 16 },
  label: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  box: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 56, borderWidth: 2, borderCurve: "continuous", borderRadius: radius.md, paddingHorizontal: 16 },
  value: { flex: 1, minWidth: 0 },
  search: { paddingHorizontal: 24, paddingTop: 14 },
  flush: { marginBottom: 0 },
  list: { paddingVertical: 8, paddingBottom: 32 },
  empty: { paddingVertical: 32, paddingHorizontal: 20 },
  option: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 54, paddingHorizontal: 24, paddingVertical: 8 },
});
