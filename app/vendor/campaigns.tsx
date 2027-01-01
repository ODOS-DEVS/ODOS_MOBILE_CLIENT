import { Badge, EmptyState, ErrorState, formatPrice, Icon, Media, Notice, Press, Skeleton, Txt } from "@/components/ui";
import { ReviewedProduct } from "@/components/vendor/marketing/ReviewedProduct";
import { VerifyFirst } from "@/components/vendor/marketing/VerifyFirst";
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
          <VerifyFirst />
          {!open.data ? (
            <Skeleton height={230} round={radius.lg} />
          ) : open.data.length ? (
            open.data.map((campaign) => (
              <OpenCampaign key={campaign.id} campaign={campaign} sent={entries.data?.filter((entry) => entry.campaignId === campaign.id).length ?? 0} />
            ))
          ) : (
            <EmptyState compact icon="megaphone" title="Nothing open right now" message="When ODOS runs a season or a sale, we’ll tell you and you can put your products in it here." />
          )}
          {entries.error && !entries.data ? (
            <Notice tone="warning" message="We couldn’t load the products you’ve already entered. Pull down to try again." />
          ) : entries.data?.length ? (
            <SellerSection title="What you’ve sent" gap={4}>
              {entries.data.map((entry) => (
                <ReviewedProduct
                  key={entry.id}
                  title={entry.productTitle}
                  imageUrl={entry.productImageUrl}
                  lines={[
                    entry.proposedPrice == null
                      ? null
                      : `${formatPrice(entry.proposedPrice)}${entry.proposedOldPrice ? `, down from ${formatPrice(entry.proposedOldPrice)}` : ""}`,
                    `${entry.campaignTitle}, sent ${longDay(entry.createdAt)}`,
                    entry.status === "approved" && entry.unitsSoldSinceApproval ? `${plural(entry.unitsSoldSinceApproval, "unit")} sold since it was approved` : null,
                  ]}
                  status={entry.status}
                  notes={entry.reviewNotes}
                  over={entry.campaignEnded}
                />
              ))}
            </SellerSection>
          ) : null}
        </SellerScroll>
      )}
    </SellerScreen>
  );
}

/** A campaign taking entries, and what it asks for. */
function OpenCampaign({ campaign, sent }: { campaign: Campaign; sent: number }) {
  const { colors } = useTheme();
  const terms = [
    campaign.minDiscount ? `At least ${campaign.minDiscount}% off.` : null,
    campaign.closesAt ? `Closes ${longDay(campaign.closesAt)}.` : null,
  ].filter(Boolean);
  const said = sent ? `You’ve sent ${plural(sent, "product")}` : null;
  return (
    <Press
      onPress={() => router.push(`/vendor/campaign-submit/${encodeURIComponent(campaign.slug)}` as never)}
      sink={0.985}
      accessibilityLabel={[`${campaign.title}.`, ...terms, said, "Choose products to enter"].filter(Boolean).join(" ")}
      style={[styles.card, { borderColor: colors.line }]}
    >
      {campaign.imageUrl ? <Media source={campaign.imageUrl} name={campaign.title} style={styles.photo} /> : null}
      <View style={styles.row}>
        <View style={styles.words}>
          <Txt variant="subheading">{campaign.title}</Txt>
          {campaign.subtitle ? (
            <Txt variant="small" color="muted">
              {campaign.subtitle}
            </Txt>
          ) : null}
          {terms.length ? <Txt variant="small">{terms.join(" ")}</Txt> : null}
          {said ? <Badge label={said} style={styles.sent} /> : null}
        </View>
        <Icon name="chevron-right" size={18} color={colors.muted} />
      </View>
    </Press>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", overflow: "hidden" },
  photo: { width: "100%", aspectRatio: 2.4 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  words: { flex: 1, minWidth: 0, gap: 3 },
  sent: { marginTop: 4 },
});
