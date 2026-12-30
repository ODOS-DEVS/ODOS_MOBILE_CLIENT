import { useCartCatcher } from "@/components/brand/DotFlight";
import { IconButton } from "@/components/ui";
import { useCart } from "@/context/CartContext";
import { router, useIsFocused } from "expo-router";
import React from "react";
import { View } from "react-native";
import Reanimated from "react-native-reanimated";

/** The cart in a market's bar. What is added from a stall flies here. */
export function MarketCart() {
  const { cartItemCount } = useCart();
  const { ref, style } = useCartCatcher(useIsFocused());
  return (
    <View ref={ref} collapsable={false}>
      <Reanimated.View style={style}>
        <IconButton icon="shopping-bag" label="Cart" count={cartItemCount} onPress={() => router.navigate("/(root)/(tabs)/cart")} />
      </Reanimated.View>
    </View>
  );
}
