import { CardSkeleton, EmptyState, ErrorState, Media, Notice, Press, Txt } from "@/components/ui";
import { ReviewedProduct } from "@/components/vendor/marketing/ReviewedProduct";
import { SellerScreen, SellerScroll } from "@/components/vendor/SellerScreen";
import { SellerSection } from "@/components/vendor/SellerSection";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useVendorSession } from "@/hooks/useVendorSession";
import { getOpenCampaigns, type Campaign } from "@/services/sellerMarketingService";
import { fetchVendorCampaignOptIns } from "@/services/storeService";
import { longDay, plural } from "@/utils/sellerFigures";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

export default function VendorCampaignsScreen() {
  const { session } = useVendorSession();
  const open = useSellerQuery("campaigns", getOpenCampaigns);
  const entries = useSellerQuery("campaign-entries", () => fetchVendorCampaignOptIns(session));
  const refresh = () => Promise.all([open.refresh(), entries.refresh()]);

  return (
    <SellerScreen title="Campaigns" requires="products">
      {open.error && !open.data ? (
        <ErrorState error={open.error} onRetry={() => void refresh()} />
      ) : (
        <SellerScroll onRefresh={() => void refresh()} isRefreshing={open.isRefreshing}>
          <Txt color="muted">ODOS runs seasonal events and invites shops to put products forward. Every entry is reviewed before it goes live.</Txt>
          {!open.data ? (
            <CardSkeleton />
          ) : open.data.length ? (
            open.data.map((campaign) => <CampaignCard key={campaign.id} campaign={campaign} />)
          ) : (
            <EmptyState
              icon="megaphone"
              title="No campaigns open right now"
              message="When ODOS opens a campaign for entries you’ll get a notification, and it will appear here."
            />
          )}
          {entries.error && !entries.data ? (
            <Notice tone="warning" message="We couldn’t load the products you’ve already entered. Pull down to try again." />
          ) : entries.data?.length ? (
            <SellerSection title="Your entries" gap={2}>
              {entries.data.map((entry) => (
                <ReviewedProduct
                  key={entry.id}
                  title={entry.productTitle}
                  lines={[
                    entry.campaignTitle,
                    entry.status === "approved" && entry.unitsSoldSinceApproval ? `${plural(entry.unitsSoldSinceApproval, "unit")} sold since it was approved` : null,
                  ]}
                  status={entry.status}
                  notes={entry.reviewNotes}
                />
              ))}
            </SellerSection>
          ) : null}
        </SellerScroll>
      )}
    </SellerScreen>
  );
}

function CampaignCard({ campaign }: { campaign: Campaign }) {
  const { colors } = useTheme();
  const terms = [
    campaign.minDiscount ? `at least ${campaign.minDiscount}% off` : null,
    campaign.closesAt ? `entries close ${longDay(campaign.closesAt)}` : null,
  ].filter(Boolean);
  return (
    <Press
      onPress={() => router.push(`/vendor/campaign-submit/${encodeURIComponent(campaign.slug)}` as never)}
      sink={0.985}
      accessibilityLabel={`${campaign.title}. ${terms.join(", ")}. Choose products to enter`}
      style={[styles.card, { borderColor: colors.line, backgroundColor: colors.surface }]}
    >
      {campaign.imageUrl ? <Media source={campaign.imageUrl} name={campaign.title} style={styles.banner} /> : null}
      <View style={styles.words}>
        <Txt variant="heading">{campaign.title}</Txt>
        {campaign.subtitle ? <Txt color="muted">{campaign.subtitle}</Txt> : null}
        {terms.length ? <Txt variant="small">{terms.join(", ").replace(/^./, (letter) => letter.toUpperCase())}</Txt> : null}
        <Txt variant="label" weight="semibold" color="accentInk" style={styles.enter}>
          Choose products
        </Txt>
      </View>
    </Press>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: radius.lg, overflow: "hidden" },
  banner: { width: "100%", aspectRatio: 2.4 },
  words: { padding: 16, gap: 6 },
  enter: { marginTop: 6 },
});
