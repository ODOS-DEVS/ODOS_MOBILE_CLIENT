import { useDotFlight } from "@/components/brand/DotFlight";
import { Button } from "@/components/ui/Button";
import { haptic } from "@/components/ui/haptics";
import { IconButton } from "@/components/ui/IconButton";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";
import { MAX_LINE_QUANTITY } from "@/utils/cartLines";
import { openProductDetail } from "@/utils/productNavigation";
import { cleanOptions, initialOption, needsChoosing } from "@/utils/variantChoice";
import React, { useRef } from "react";
import { AccessibilityInfo, View, type ColorValue, type StyleProp, type ViewInstance, type ViewStyle } from "react-native";

interface AddToCartBtnProps {
  item: {
    id: string;
    title: string;
    category?: string;
    price: number;
    image?: any;
    imageKey?: string;
    imageUrl?: string;
    colorOptions?: string[];
    sizeOptions?: string[];
    storeId?: string | null;
    stock?: number;
  };
  containerStyle?: StyleProp<ViewStyle>;
  iconSize?: number;
  /** The circle, for the icon variant. */
  buttonSize?: number;
  /** `icon` sits on a photo or in a row; `stepper` turns into a quantity once added. */
  variant?: "icon" | "stepper";
  iconVariant?: "accent" | "overlay" | "outline";
  stepperLayout?: "fixed" | "fluid";
  stepperTone?: "solid" | "soft" | "accent" | "compact";
  stepperIdleLabel?: string;
  /** Kept for older callers; the icon now takes its colour from the theme. */
  iconColor?: ColorValue;
}

const AddToCartBtn = ({
  item,
  containerStyle,
  iconSize = 18,
  buttonSize = 38,
  variant = "icon",
  iconVariant = "accent",
  stepperLayout = "fixed",
  stepperTone = "solid",
  stepperIdleLabel = "Add to cart",
}: AddToCartBtnProps) => {
  const { cart, addToCart, setQuantity, removeItem, getItemQuantity } = useCart();
  const { showErrorToast } = useToast();
  const { throwToCart } = useDotFlight();
  const at = useRef<ViewInstance>(null);
  const quantity = getItemQuantity(item.id);
  const lines = cart.filter((line) => line.id === item.id);
  const sizes = cleanOptions(item.sizeOptions);
  const colors = cleanOptions(item.colorOptions);
  const most = Math.max(1, Math.min(item.stock || MAX_LINE_QUANTITY, MAX_LINE_QUANTITY));

  const add = () => {
    // A size or colour nobody chose is the wrong one to send, so the page asks.
    if (needsChoosing({ sizes, colors })) {
      openProductDetail({ id: item.id, title: item.title, price: item.price, category: item.category, imageKey: item.imageKey, imageUrl: item.imageUrl });
      return;
    }
    if (item.stock === 0) {
      showErrorToast("That's sold out.");
      return;
    }
    if (quantity >= most) {
      haptic.warning();
      showErrorToast(item.stock && item.stock <= most ? `You already have all ${most} in your cart.` : `You can buy ${most} of one item at a time.`);
      return;
    }
    // The dot carries the news into the cart, so no message has to cover the page.
    throwToCart(at.current);
    void addToCart({ ...item, selectedSize: initialOption(sizes), selectedColor: initialOption(colors) });
    AccessibilityInfo.announceForAccessibility(quantity === 0 ? "Added to cart" : `${quantity + 1} in your cart`);
  };

  if (variant === "stepper") {
    const fluid = stepperLayout === "fluid";
    return (
      <View ref={at} collapsable={false} style={[fluid ? { alignSelf: "stretch" } : null, containerStyle]}>
        {/* With two sizes in the cart there is no one quantity to change here. */}
        {lines.length === 1 ? (
          <QuantityStepper
            value={quantity}
            min={0}
            max={most}
            label={`Quantity of ${item.title}`}
            onChange={(next) => (next > 0 ? setQuantity(lines[0].key, next) : void removeItem(lines[0].key))}
            style={fluid ? { alignSelf: "stretch", justifyContent: "space-between" } : undefined}
          />
        ) : (
          <Button
            label={stepperIdleLabel}
            accessibilityLabel={`Add ${item.title} to cart`}
            icon="shopping-bag"
            variant={stepperTone === "accent" ? "accent" : stepperTone === "solid" ? "primary" : "outline"}
            full={fluid}
            onPress={add}
          />
        )}
      </View>
    );
  }

  return (
    <View ref={at} collapsable={false}>
    <IconButton
      icon={quantity > 0 ? "shopping-bag" : "plus"}
      variant={iconVariant}
      size={buttonSize}
      iconSize={iconSize}
      count={quantity}
      label={quantity > 0 ? `Add another ${item.title}, in cart` : `Add ${item.title} to cart`}
      onPress={add}
      style={containerStyle}
    />
    </View>
  );
};

export default AddToCartBtn;
