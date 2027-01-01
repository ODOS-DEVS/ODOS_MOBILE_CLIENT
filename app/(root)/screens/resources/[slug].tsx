import { GuidePage } from "@/components/help/guides/GuidePage";
import { ResourcePage } from "@/components/help/resources/ResourcePage";
import { getGuide } from "@/constants/resourceGuides";
import { goBackOr } from "@/utils/navigation";
import { router, useLocalSearchParams, type Href } from "expo-router";
import React from "react";

const back = () => goBackOr(router, { fallback: "/(root)/screens/profileScreens/helpAndSupport/Resources" as Href });

/** A guide by its name: one that ships with the app, or one the ODOS team published. */
export default function ResourceScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const guide = getGuide(slug);
  return guide ? <GuidePage key={guide.slug} guide={guide} onBack={back} /> : <ResourcePage key={slug} slug={slug} onBack={back} />;
}
