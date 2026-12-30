import { EmptyState, type IconName } from "@/components/ui";
import { openSignInFromApp } from "@/utils/authNavigation";
import { useRouter } from "expo-router";
import React from "react";

/** A page that belongs to an account, opened by someone who isn't signed in. */
export function SignInState({ icon, title, message }: { icon: IconName; title: string; message: string }) {
  const router = useRouter();
  return <EmptyState icon={icon} title={title} message={message} action={{ label: "Log in", variant: "accent", onPress: () => openSignInFromApp(router) }} />;
}
