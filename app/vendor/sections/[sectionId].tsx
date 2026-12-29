import { EmptyState, ErrorState } from "@/components/ui";
import { SectionForm } from "@/components/vendor/marketing/SectionForm";
import { SellerScreen, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { getSectionProducts, getSections } from "@/services/sellerMarketingService";
import { useLocalSearchParams } from "expo-router";
import React from "react";

export default function VendorSectionScreen() {
  const { sectionId = "" } = useLocalSearchParams<{ sectionId: string }>();
  const sections = useSellerQuery("sections", getSections);
  const chosen = useSellerQuery(`section-products:${sectionId}`, (token) => getSectionProducts(token, sectionId));
  const section = sections.data?.find((entry) => entry.id === sectionId);
  const error = (!sections.data && sections.error) || (!chosen.data && chosen.error);
  if (section && chosen.data) return <SectionForm key={sectionId} section={section} chosen={chosen.data} />;
  return (
    <SellerScreen title="Section" requires="products">
      {sections.data && !section ? (
        <EmptyState icon="layout-grid" title="This section is gone" message="It may have been deleted on another device." />
      ) : error ? (
        <ErrorState
          error={error}
          onRetry={() => {
            void sections.refresh();
            void chosen.refresh();
          }}
        />
      ) : (
        <SellerSkeleton />
      )}
    </SellerScreen>
  );
}
