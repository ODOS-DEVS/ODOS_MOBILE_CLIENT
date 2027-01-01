# OdosMarket

The ODOS shopping app: browse shops and markets, pay, follow the delivery, and run a shop.
Expo SDK 58, Expo Router, React Native 0.88, TypeScript, NativeWind, Zustand. iPhone and Android.

- How it looks and why: [docs/DESIGN.md](docs/DESIGN.md)
- How we work on it: [CONTRIBUTING.md](CONTRIBUTING.md)

| The rest of ODOS | |
|---|---|
| Server | [ODOS_MOBILE_BACKEND](https://github.com/ODOS-DEVS/ODOS_MOBILE_BACKEND) |
| Website | [web_odos](https://github.com/ODOS-DEVS/web_odos) |
| Admin | [ODOS_ADMIN](https://github.com/ODOS-DEVS/ODOS_ADMIN) |
| Rider app | [ODOS_DELIVERY_APP](https://github.com/ODOS-DEVS/ODOS_DELIVERY_APP) |

## Run it

Needs Node 22.

```bash
npm install
cp .env.example .env        # then set EXPO_PUBLIC_API_URL
npx expo start --go         # scan the code with Expo Go
```

On a real phone, `127.0.0.1` is the phone itself: use your computer's address on the Wi-Fi, or a hosted server.
Google sign-in, Apple sign-in and push notifications need a real build; Expo Go doesn't have them.

`.env.example` lists the settings. Builds take theirs from `eas.json`. Everything starting with
`EXPO_PUBLIC_` ends up inside the app, so never put a secret there.

Check a change with `npx tsc --noEmit`, `npm run lint` and the small tests: `npx tsx scripts/test-details.ts`
(and the other `scripts/test-*.ts`).

## Where things are

```
app/            one file per screen
  (root)/(tabs)/   the five tabs
  (root)/screens/  everything a shopper opens from them
  vendor/          the seller's side
components/     pieces of screens, by subject; ui/ has the building blocks
constants/      colours, sizes, password rules, legal addresses
context/        sign-in, cart, notifications
hooks/          loading and saving data
services/       every request to the server
stores/         state kept on the phone
utils/          small functions with no screen of their own
```

## Rules worth keeping

- **The server decides** prices, stock, delivery fees and what an order may do next. The app shows it.
- **Addresses** ask what a place is near first; street, house number and GhanaPost code are optional.
  `utils/addressWords.ts` has the same rules as the website and the server: change all three together.
- **Only the customer** confirms an order has arrived, or the rider with the customer's code. A shop can't.
- **Colours** are white or dark, plus orange. Say "shop", not "store".
- **Card numbers** are typed on the payment page, never in the app.

## Build it

```bash
eas build --platform android --profile preview                     # an APK to install directly
eas build --platform ios --profile production --auto-submit        # TestFlight
```

Both talk to the live server. Release the server before the app when a change needs both.
`ios/` and `android/` are generated and not in git: run `npx expo prebuild` before building on your own computer.

Proprietary, ODOS-DEVS.
