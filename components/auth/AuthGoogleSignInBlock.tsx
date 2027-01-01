import SocialSignInRow from "@/components/auth/SocialSignInRow";
import AuthGoogleSignInBlockOAuth from "@/components/auth/AuthGoogleSignInBlockOAuth";
import { Notice } from "@/components/ui/Notice";
import { canUseGoogleAuthRequest } from "@/constants/googleAuth";
import {
  useGoogleSignInFallback,
  type GoogleSignInControls,
} from "@/hooks/useGoogleSignIn";
import { useAppleSignIn } from "@/hooks/useAppleSignIn";
import React from "react";
import { View } from "react-native";

type AuthGoogleSignInBlockProps = {
  variant: "signin" | "signup";
  disabled?: boolean;
  /** Return false to block the Google flow (e.g. missing terms consent). */
  beforeSignIn?: () => boolean;
};

function AuthGoogleSignInBlockFallback({
  variant,
  disabled,
  beforeSignIn,
}: AuthGoogleSignInBlockProps) {
  const google = useGoogleSignInFallback();
  return (
    <AuthGoogleSignInBlockContent
      variant={variant}
      google={google}
      disabled={disabled}
      beforeSignIn={beforeSignIn}
    />
  );
}

export default function AuthGoogleSignInBlock({
  variant,
  disabled,
  beforeSignIn,
}: AuthGoogleSignInBlockProps) {
  if (canUseGoogleAuthRequest()) {
    return (
      <AuthGoogleSignInBlockOAuth
        variant={variant}
        disabled={disabled}
        beforeSignIn={beforeSignIn}
      />
    );
  }

  return (
    <AuthGoogleSignInBlockFallback
      variant={variant}
      disabled={disabled}
      beforeSignIn={beforeSignIn}
    />
  );
}

type ContentProps = AuthGoogleSignInBlockProps & {
  google: GoogleSignInControls;
};

export function AuthGoogleSignInBlockContent({
  google,
  disabled = false,
  beforeSignIn,
}: ContentProps) {
  const { signIn, error, clearError, isLoading } = google;
  const apple = useAppleSignIn();

  const guard = () => {
    if (beforeSignIn && !beforeSignIn()) {
      return false;
    }
    return true;
  };

  return (
    <View>
      {/* Either provider can fail, and only one can be mid-flight at a time,
          so a single banner shows whichever spoke last. */}
      <Notice tone="danger" message={error || apple.error} style={{ marginBottom: 12 }} />

      <SocialSignInRow
        disabled={disabled}
        showApple={apple.isAvailable}
        googleLoading={isLoading}
        onGooglePress={async () => {
          if (!guard()) {
            return;
          }
          apple.clearError();
          clearError();
          await signIn();
        }}
        appleLoading={apple.isLoading}
        onApplePress={async () => {
          if (!guard()) {
            return;
          }
          clearError();
          apple.clearError();
          await apple.signIn();
        }}
      />
    </View>
  );
}
