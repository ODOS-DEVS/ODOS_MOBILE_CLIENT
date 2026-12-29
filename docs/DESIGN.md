# ODOS app: look, parts and rules

A phone app in its own right. Never port a web page: think of the thumb, one job per screen, things that respond to touch.

## The idea: the dot
The logo is "odos" and an orange dot. The dot is the app's one character. It gathers the splash into the logo, opens each page of the tour, hops between tabs, flies into the cart. Use it for moments of progress or success (a step reached, a payment landed), never as decoration.

## Colour
`constants/tokens.json`, light and dark. No hex in screens.
- White page, deep ink words, soft grey-lilac panels (`surfaceMuted`). No borders to make boxes: a fill or space does it.
- `accent` is a FILL (orange, with `accentForeground` ink on it). Words or icons in orange use `accentInk`. One accent button per screen: the step forward.
- `cloth` / `clothFor(name, index)` from `constants/theme`: flat bright fills (maize, rose, sky, dot, leaf, indigo, night), each with its `ink`. For things with an identity (a category, a wallet, a voucher, a level, an empty state). One big field of cloth per screen is strong; six small ones is noise, except in a grid of categories.
- States keep `success/warning/danger` + `Soft`.

## Type
Montserrat. `Txt`: `hero` 40 (one-line moments), `display` 38 (the one number), `title` 30 (page names), `heading` 21, `subheading` 16.5, `body` 15, `label` 14, `small` 13, `caption` 12. Big, tight and extra bold at the top of a page; quiet below it. Sentence case.

## Shape
`radius`: sm 10, md 16, lg 22, xl 28, sheet 32. Photos are the design: large, `lg`/`xl` corners, no outline, no shadow. Only what floats has a shadow. Page margin `useResponsive().horizontalPadding`. Touch 48+. Main buttons 58 high.

## Page patterns
- Tab page: big `title` in the scroll, then content. Pushed page: `ScreenHeader` (round soft back button), its `title` large in the page when the page is a place, small in the header when it is a task.
- The main action docks in `BottomBar` in thumb reach. Choices open in a `Sheet`, not a new page, unless they need a keyboard and more than two fields.
- Long forms are short steps. Never a wall of fields.
- A status page leads with a cloth panel that says in plain words where things stand and what is next.
- Lists: rows on the page with space between, or one soft `RowGroup`. Not a stack of outlined cards.
- Empty state: a cloth panel or big type with one clear action. Loading: skeletons in the real shape.
- Every tab screen ends with `paddingBottom: useTabBarContentInsetFromContext()`.

## Motion
Reanimated, with `spring` (`drop`, `settle`, `quick`) from `@/components/ui`. `Reveal order` for a page's 2 to 4 main parts on first arrival, `Pop` for something that lands (both in `components/brand/Reveal`). Never on every card of a list, never looping, except in the tour. `useReducedMotion()` must give the end state. `haptic` on choices and results. `useDotFlight().throwToCart(ref.current)` for anything added to the cart; `useCartCatcher()` for a cart icon on a pushed screen.

## Words
Short, plain, human. A button says what happens. Errors say what to do next. No "A · B" strings, no ALL CAPS labels, no arrows typed in text, no emoji, no marketing filler, no explaining what is obvious.

## Parts
`import { … } from "@/components/ui"`: Txt, Button (primary/accent/outline/ghost/danger; sm/md/lg; full, loading), IconButton (plain/soft/outline/overlay/accent), Press, Icon, TextField, Badge, CountBadge, Chip, ChipRow, Segmented, Sheet, confirm(), ListRow, ToggleRow, RowGroup, Card, Rule, Notice, EmptyState, ErrorState, Skeleton, Money, Price, formatMoney, formatPrice, Rating, QuantityStepper, Media, SectionHeader, ScreenHeader, BottomBar, CarouselDots, ShowMoreButton. `Wordmark`, `Reveal`, `Pop`, `DotFlight` in `@/components/brand`.
NativeWind drops `style={({ pressed }) => …}` silently: use `Press`.

## Sizes
320 to 430 wide, both themes, large text. Prices, names and buttons wrap before they shrink.
