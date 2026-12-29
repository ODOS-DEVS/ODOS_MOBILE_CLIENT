import { IconButton } from "@/components/ui/IconButton";
import { useToast } from "@/context/ToastContext";
import { useWishlist } from "@/context/WishlistContext";
import React from "react";
import type { ColorValue, StyleProp, ViewStyle } from "react-native";

interface AddToWishListProps {
  product: {
    id: string;
    image?: any;
    title: string;
    category?: string;
    price?: number;
    oldPrice?: number;
    rating?: number;
    reviews?: any;
  };
  /** Size of the heart. */
  size?: number;
  /** The circle around it. */
  buttonSize?: number;
  variant?: "overlay" | "outline" | "plain";
  containerStyle?: StyleProp<ViewStyle>;
  /** Kept for older callers; the heart now takes its colour from the theme. */
  iconColor?: ColorValue;
  activeIconColor?: ColorValue;
}

const AddToWishList: React.FC<AddToWishListProps> = ({
  product,
  size = 18,
  buttonSize = 36,
  variant = "overlay",
  containerStyle,
}) => {
  const { wishlist, addToWishlist, removeFromWishlist } = useWishlist();
  const { showToast, showErrorToast } = useToast();

  const id = String(product.id);
  const saved = wishlist.some((item) => item.id === id);

  const toggle = async () => {
    const kept = saved ? await removeFromWishlist(id) : await addToWishlist({ ...product, id });
    if (!kept) showErrorToast("We couldn't save that. Check your connection and try again.");
    else showToast(saved ? "Removed from saved items" : "Added to saved items");
  };

  return (
    <IconButton
      icon="heart-outline"
      variant={variant}
      size={buttonSize}
      iconSize={size}
      selected={saved}
      label={saved ? `Remove ${product.title} from saved items` : `Save ${product.title}`}
      onPress={toggle}
      style={containerStyle}
    />
  );
};

export default AddToWishList;
