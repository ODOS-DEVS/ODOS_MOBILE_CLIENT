import { EmptyState, ErrorState, type IconName } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { openSignInFromApp } from "@/utils/authNavigation";
import { useRouter } from "expo-router";
import React from "react";

/** Logged in, but ODOS could not be asked who they are. */
export function UnreachedState() {
  const { refreshCurrentUser, isRefreshingSession } = useAuth();
  return (
    <ErrorState
      title="Can’t reach ODOS"
      message="You’re still logged in. Check your connection and try again."
      onRetry={() => void refreshCurrentUser()}
      retrying={isRefreshingSession}
    />
  );
}

/** A page that belongs to an account, opened by someone who isn't signed in. */
export function SignInState({ icon, title, message, secondary }: { icon: IconName; title: string; message: string; secondary?: { label: string; onPress: () => void } }) {
  const router = useRouter();
  const { isUnreached } = useAuth();
  if (isUnreached) return <UnreachedState />;
  return (
    <EmptyState icon={icon} title={title} message={message} action={{ label: "Log in", variant: "accent", onPress: () => openSignInFromApp(router) }} secondary={secondary} />
  );
}
