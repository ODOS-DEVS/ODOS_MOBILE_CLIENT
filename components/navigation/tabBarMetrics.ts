/** The floating bar. */
export const TAB_BAR_HEIGHT = 68;
/** On a tablet the tabs stay within reach of each other. */
export const TAB_BAR_MAX_WIDTH = 440;
/** Between the bar and the last thing on a page. */
const GAP = 12;

export type TabBarMetrics = {
  /** From the bottom of the screen to the bar. */
  lift: number;
  /** From the bottom of the screen to the top of the bar. */
  barTotalHeight: number;
  /** The space a tab screen leaves at its end. */
  contentBottomInset: number;
};

export function computeTabBarMetrics(bottomInset = 0): TabBarMetrics {
  // Over a home indicator the bar sits a little into its space, as the system's own does.
  const lift = Math.max(bottomInset - 10, 12);
  const barTotalHeight = lift + TAB_BAR_HEIGHT;
  return { lift, barTotalHeight, contentBottomInset: barTotalHeight + GAP };
}
