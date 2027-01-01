import { TextField, type IconName } from "@/components/ui";
import type { StoreSocialLinks } from "@/utils/social";
import React from "react";
import { View } from "react-native";

type LinkField = keyof StoreSocialLinks;

const FIELDS: { key: LinkField; label: string; icon: IconName; placeholder: string }[] = [
  { key: "instagramUrl", label: "Instagram", icon: "logo-instagram", placeholder: "@yourstore" },
  { key: "facebookUrl", label: "Facebook", icon: "logo-facebook", placeholder: "facebook.com/yourstore" },
  { key: "tiktokUrl", label: "TikTok", icon: "video", placeholder: "@yourstore" },
  { key: "twitterUrl", label: "X / Twitter", icon: "logo-twitter", placeholder: "@yourstore" },
  { key: "websiteUrl", label: "Website", icon: "globe", placeholder: "yourstore.com" },
];

/** The shop's pages elsewhere. A name or a full link both work. */
export default function StoreSocialLinksEditor({
  value,
  errors = {},
  onChange,
}: {
  value: Record<LinkField, string>;
  errors?: Partial<Record<LinkField, string>>;
  onChange: (key: LinkField, text: string) => void;
}) {
  return (
    <View>
      {FIELDS.map((field) => (
        <TextField
          key={field.key}
          label={field.label}
          icon={field.icon}
          placeholder={field.placeholder}
          value={value[field.key]}
          onChangeText={(text) => onChange(field.key, text)}
          errorMessage={errors[field.key]}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          maxLength={255}
        />
      ))}
    </View>
  );
}
