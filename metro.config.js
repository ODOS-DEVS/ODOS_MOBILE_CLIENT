const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// The map draws natively. In a browser preview its screens show their own "no map" state instead.
const resolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, name, platform) => {
  if (platform === "web" && name === "@rnmapbox/maps") return { type: "empty" };
  if (platform === "web" && name === "expo-secure-store") return { type: "sourceFile", filePath: path.join(__dirname, "scripts/preview/secure-store.js") };
  return (resolve ?? context.resolveRequest)(context, name, platform);
};

module.exports = withNativeWind(config, { input: "./app/global.css" });
