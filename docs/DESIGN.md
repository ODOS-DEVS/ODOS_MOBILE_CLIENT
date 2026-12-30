# ODOS app: look, parts and rules

A modern marketplace app: products soon, everything where people expect it, one accent colour. Calm, dense and exact. The finished examples are Home, Categories, a category's list, the product page, the cart and Account.

## Colour
Orange with white, or orange with near-black. Nothing else.
- `constants/tokens.json`, light and dark. No hex in screens.
- The page is `background`. `surfaceMuted` fills controls. `line` outlines groups.
- `accent` is a FILL with `accentForeground` ink on it: the one step forward on a screen, sale badges, counts, progress. Words and small icons in orange use `accentInk`. `accentSoft` is the quiet orange ground for one highlighted line, such as an offer or a prompt.
- `success` and `warning` are neutral and orange by design. `danger` (red) is only for errors, deleting and what is sold out.
- `cloth.dot` and `cloth.night` are for the tour, the splash and small brand marks. Do not use them for panels in the app, and do not add colours by name, category or level.
- A photo is the only other colour. No photo: `Media` shows quiet initials.

## Type
Montserrat. `Txt`: `title` 22 (a tab's own name), `heading` 17 (a section), `subheading` 15.5 (cards, screen headers, prices), `body` 14.5, `label` 13.5, `small` 12.5, `caption` 11.5. `hero` and `display` 30 are for a balance or one finished moment, once per screen at most. Weight and space make the hierarchy, not size. Sentence case.

## Shape and space
`radius`: sm 6, md 10, lg 12, xl 16, sheet 22. Cards and groups: 1px `line`, `lg` corners, 12 to 14 padding, no shadow and no fill. Only what floats has a shadow. Photos `lg`, or `md` when under 90. Sections are 26 apart, a heading 12 above its content, things in a list 14 apart. Page margin `useResponsive().horizontalPadding`. Touch 44+ (a smaller control gets `hitSlop`).

No panel taller than its content needs. No poster, no illustration panel, no card that fills the screen. If a card holds two lines, it is two lines high.

## Page patterns
- Pushed page: `ScreenHeader` with its title (and a count or state as `subtitle`), then straight to the content. No large title repeated in the page.
- Tab page: `title` or the search field at the top.
- List page: header, one row of chips, the list. Product lists are `ProductList`; shelves are `ProductShelf`.
- A status page (order, booking, return): one outlined card with the state in a `heading`, one line on what is next, slim progress in `accent`. Then the action, then details as rows.
- Choices and settings: `RowGroup` with `ListRow`s, one line each.
- Forms: short steps, `TextField`s, the button docked in `BottomBar`. Choices open in a `Sheet`.
- Finished moments (paid, delivered): the ODOS dot or a tick, a `title`, one line, what to do next. Centred, on the plain page.
- Empty: `EmptyState` with one action. Loading: skeletons in the real shape. Failed: `ErrorState` with retry.
- Every tab screen ends with `paddingBottom: useTabBarContentInsetFromContext()`.

## Motion
Splash, tour, tab bar and the dot flying to the cart are the brand's moments: leave them. Elsewhere motion only answers a touch or shows a change. No entrance animation on lists or sections. `useReducedMotion()` must give the end state. `haptic` on choices and results.

## Words
Short, plain, human. Name things as every shopping app does: Shops, Categories, Orders, Campaigns, not "aisles", "stalls" or "walk the shops". A button says what happens. Errors say what to do next. No "A · B" strings, no ALL CAPS, no arrows typed in text, no emoji, no filler.

## Home
Banner, deals, categories, trending, picks, shops, markets, services, campaigns, new arrivals, then the catalogue. A layout published in the admin replaces that order here and on the website.

## Parts
`import { … } from "@/components/ui"`: Txt, Button (primary/accent/outline/ghost/danger; sm/md/lg; full, loading), IconButton (plain/soft/outline/overlay/accent), Press, Icon, TextField, Badge, CountBadge, Chip, ChipRow, Segmented, Sheet, confirm(), ListRow, ToggleRow, RowGroup, Card, Rule, Notice, EmptyState, ErrorState, Skeleton, Money, Price, formatMoney, formatPrice, Rating, QuantityStepper, Media, SectionHeader, ScreenHeader, BottomBar, CarouselDots, ShowMoreButton.
NativeWind drops `style={({ pressed }) => …}` silently: use `Press`.

## Sizes
320 to 430 wide, both themes, large text. Prices, names and buttons wrap before they shrink.
