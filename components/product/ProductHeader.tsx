import AddToWishList from "@/components/buttons/AddToWishList";
import { PageTabs, PhotoHeader, type PageTab } from "@/components/catalog/PhotoHeader";
import { IconButton } from "@/components/ui";
import { router } from "expo-router";
import React from "react";
import type { Animated } from "react-native";

const back = () => (router.canGoBack() ? router.back() : router.replace("/(root)/(tabs)"));

/** The product's bar: share, save and the bag, then its parts once the photo is gone. */
export function ProductHeader({
  title,
  scrollY,
  solidAt,
  wishlistProduct,
  onShare,
  parts,
  part,
  onPart,
}: {
  title: string;
  scrollY: Animated.Value;
  solidAt: number;
  wishlistProduct: React.ComponentProps<typeof AddToWishList>["product"];
  onShare: () => void;
  parts: PageTab[];
  /** The one on screen, or null while the photo still shows. */
  part: string | null;
  onPart: (key: string) => void;
}) {
  return (
    <PhotoHeader
      title={title}
      scrollY={scrollY}
      solidAt={solidAt}
      onBack={back}
      actions={
        <>
          <IconButton icon="share" variant="overlay" size={38} iconSize={18} label="Share this product" onPress={onShare} />
          <AddToWishList product={wishlistProduct} buttonSize={38} size={18} />
        </>
      }
    >
      {part ? <PageTabs tabs={parts} at={part} onPick={onPart} /> : null}
    </PhotoHeader>
  );
}
