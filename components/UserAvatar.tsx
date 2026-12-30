import CommerceImage from "@/components/media/CommerceImage";
import { Icon } from "@/components/ui/Icon";
import { Txt } from "@/components/ui/Txt";
import { clothFor } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { resolveApiMediaUrl } from "@/utils/media";
import React, { useMemo, useState } from "react";
import { StyleSheet, View, type ImageStyle, type StyleProp, type ViewStyle } from "react-native";

type UserAvatarProps = {
  avatarUrl?: string | null;
  /** Without a photo, the first letter of this on the person's own cloth. */
  name?: string | null;
  /** Kept for older callers. */
  gender?: string | null;
  size: number;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
  bordered?: boolean;
};

export default function UserAvatar({ avatarUrl, name, size, style, imageStyle, bordered = false }: UserAvatarProps) {
  const { colors } = useTheme();
  const url = useMemo(() => resolveApiMediaUrl(avatarUrl) ?? avatarUrl?.trim() ?? "", [avatarUrl]);
  const [failed, setFailed] = useState<string | null>(null);
  const letter = name?.trim().charAt(0).toUpperCase();
  const own = letter ? clothFor(name!.trim()) : null;
  const round = { width: size, height: size, borderRadius: size / 2 };
  const shown = Boolean(url) && failed !== url;

  return (
    <View
      style={[
        styles.face,
        round,
        { borderWidth: bordered ? Math.max(3, Math.round(size * 0.04)) : 0, borderColor: colors.surface, backgroundColor: own && !shown ? own.fill : colors.surfaceMuted },
        style,
      ]}
    >
      {shown ? (
        <CommerceImage source={{ uri: url }} onError={() => setFailed(url)} contentFit="cover" recyclingKey={url} style={[round, imageStyle]} />
      ) : own ? (
        <Txt weight="extrabold" allowFontScaling={false} style={{ color: own.ink, fontSize: size * 0.44, lineHeight: size * 0.56, letterSpacing: -1 }}>
          {letter}
        </Txt>
      ) : (
        <Icon name="user" size={Math.round(size * 0.5)} color={colors.muted} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({ face: { overflow: "hidden", alignItems: "center", justifyContent: "center" } });
