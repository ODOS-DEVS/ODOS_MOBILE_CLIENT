import { SettingsPage, SettingsSection } from "@/components/account/SettingsPage";
import { BlockedList } from "@/components/safety";
import { ListRow, RowGroup, ToggleRow } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useLogOut } from "@/hooks/useLogOut";
import { useProfileSwitch } from "@/hooks/useProfileSwitch";
import { configureBehaviorTracking } from "@/services/behaviorTracking";
import { router, type Href } from "expo-router";
import React from "react";

const NEW_PASSWORD = "/(root)/(auth)/forgotpassword" as Href;

export default function PrivacyScreen() {
  const { user } = useAuth();
  const { save, shown } = useProfileSwitch();
  const { logOutEverywhere, isLoggingOutEverywhere } = useLogOut();

  const setAnalytics = async (enabled: boolean) => {
    // Off means off now, not once the server has heard.
    configureBehaviorTracking({ enabled });
    if (!(await save({ analyticsEnabled: enabled }))) configureBehaviorTracking({ enabled: !enabled });
  };

  return (
    <SettingsPage title="Privacy and security">
      {user ? (
        <>
          <SettingsSection title="Privacy and personalisation" description="Each one is off the moment you switch it off.">
            <RowGroup soft>
              <ToggleRow
                title="Personalised picks"
                description="Suggestions based on what you look at and order"
                value={shown("personalizationEnabled", user.personalization_enabled)}
                onChange={(next) => void save({ personalizationEnabled: next })}
                divider
              />
              <ToggleRow
                title="Analytics"
                description="Help ODOS learn what you browse, save and buy, so suggestions get better"
                value={shown("analyticsEnabled", user.analytics_enabled)}
                onChange={(next) => void setAnalytics(next)}
              />
            </RowGroup>
          </SettingsSection>

          <SettingsSection title="Security" description="If you lost a phone, or someone else knows your password.">
            <RowGroup soft>
              <ListRow
                icon="lock"
                title="Change your password"
                description={`We’ll send a code to ${user.email}`}
                onPress={() => router.push({ pathname: NEW_PASSWORD, params: { email: user.email } } as unknown as Href)}
                divider
              />
              <ListRow
                icon="log-out"
                title={isLoggingOutEverywhere ? "Logging out…" : "Log out on all devices"}
                destructive
                disabled={isLoggingOutEverywhere}
                onPress={() => void logOutEverywhere()}
              />
            </RowGroup>
          </SettingsSection>

          <SettingsSection title="Blocked" description="Shops, shoppers and reviewers you don’t want to hear from.">
            <BlockedList />
          </SettingsSection>
        </>
      ) : null}
    </SettingsPage>
  );
}
