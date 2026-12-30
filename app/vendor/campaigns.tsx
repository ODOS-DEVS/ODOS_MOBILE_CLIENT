import { ErrorState, Icon, Media, Notice, Press, Skeleton, Txt } from "@/components/ui";
import { ClothPanel } from "@/components/vendor/ClothPanel";
import { ReviewedProduct } from "@/components/vendor/marketing/ReviewedProduct";
import { VerifyFirst } from "@/components/vendor/marketing/VerifyFirst";
import { SellerScreen, SellerScroll } from "@/components/vendor/SellerScreen";
import { SellerSection } from "@/components/vendor/SellerSection";
import { clothFor, radius } from "@/constants/theme";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useVendorSession } from "@/hooks/useVendorSession";
import { getOpenCampaigns, type Campaign } from "@/services/sellerMarketingService";
import { fetchVendorCampaignOptIns } from "@/services/storeService";
import { useStoreStore } from "@/stores/storeStore";
import { longDay, plural } from "@/utils/sellerFigures";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

export default function VendorCampaignsScreen() {
  const { session } = useVendorSession();
  const products = useStoreStore((state) => state.products);
  const open = useSellerQuery("campaigns", getOpenCampaigns);
  const entries = useSellerQuery("campaign-entries", () => fetchVendorCampaignOptIns(session));
  const refresh = () => Promise.all([open.refresh(), entries.refresh()]);

  return (
    <SellerScreen requires="products">
      {open.error && !open.data ? (
        <ErrorState error={open.error} onRetry={() => void refresh()} />
      ) : (
        <SellerScroll onRefresh={() => void refresh()} isRefreshing={open.isRefreshing} gap={18}>
          <Txt variant="title">Campaigns</Txt>
          <VerifyFirst />
          {!open.data ? (
            <Skeleton height={320} round={radius.xl} />
          ) : open.data.length ? (
            open.data.map((campaign, index) => (
              <Poster key={campaign.id} campaign={campaign} index={index} sent={entries.data?.filter((entry) => entry.campaignId === campaign.id).length ?? 0} />
            ))
          ) : (
            <ClothPanel tone="sky" title="Nothing open right now" body="When ODOS runs a season or a sale, we’ll tell you and you can put your products in it here." />
          )}
          {entries.error && !entries.data ? (
            <Notice tone="warning" message="We couldn’t load the products you’ve already entered. Pull down to try again." />
          ) : entries.data?.length ? (
            <SellerSection title="What you’ve sent" gap={2} style={styles.sent}>
              {entries.data.map((entry) => (
                <ReviewedProduct
                  key={entry.id}
                  title={entry.productTitle}
                  imageUrl={products.find((product) => product.id === entry.productId)?.imageUrl}
                  lines={[
                    `${entry.campaignTitle}, sent ${longDay(entry.createdAt)}`,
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

/** An invitation big enough to want to be in. */
function Poster({ campaign, index, sent }: { campaign: Campaign; index: number; sent: number }) {
  const { fill, ink } = clothFor(campaign.id, index);
  const terms = [
    campaign.minDiscount ? `At least ${campaign.minDiscount}% off.` : null,
    campaign.closesAt ? `Closes ${longDay(campaign.closesAt)}.` : null,
    sent ? `You’ve sent ${plural(sent, "product")}.` : null,
  ].filter(Boolean);
  return (
    <Press
      onPress={() => router.push(`/vendor/campaign-submit/${encodeURIComponent(campaign.slug)}` as never)}
      sink={0.985}
      accessibilityLabel={`${campaign.title}. ${terms.join(" ")} Choose products to enter`}
      style={[styles.poster, { backgroundColor: fill }]}
    >
      {campaign.imageUrl ? <Media source={campaign.imageUrl} name={campaign.title} style={styles.photo} /> : null}
      <View style={[styles.sign, { backgroundColor: fill }, campaign.imageUrl ? styles.over : styles.alone]}>
        <View style={styles.words}>
          <Txt variant="title" accessibilityRole="none" style={{ color: ink }}>
            {campaign.title}
          </Txt>
          {campaign.subtitle ? <Txt style={{ color: ink }}>{campaign.subtitle}</Txt> : null}
          {terms.length ? (
            <Txt variant="label" style={{ color: ink }}>
              {terms.join(" ")}
            </Txt>
          ) : null}
        </View>
        <View style={[styles.go, { backgroundColor: ink }]}>
          <Icon name="arrow-right" size={22} strokeWidth={2.6} color={fill} />
        </View>
      </View>
    </Press>
  );
}

const styles = StyleSheet.create({
  poster: { borderRadius: radius.xl, borderCurve: "continuous", overflow: "hidden" },
  photo: { width: "100%", aspectRatio: 1.5 },
  sign: { flexDirection: "row", alignItems: "flex-end", gap: 12, padding: 22 },
  over: { marginTop: -radius.xl, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl },
  alone: { paddingTop: 40 },
  words: { flex: 1, gap: 6 },
  go: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  sent: { marginTop: 14 },
});
