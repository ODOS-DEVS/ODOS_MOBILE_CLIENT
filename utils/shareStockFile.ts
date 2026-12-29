import type { VendorProductPerformance } from "@/services/sellerStockService";
import type { VendorProduct } from "@/types/store";
import { buildVendorStockCsv, buildVendorStockCsvFilename } from "@/utils/vendorStockExport";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

/** Writes the stock as a spreadsheet file and opens the phone's share sheet for it. */
export async function shareStockFile(products: VendorProduct[], performance: Record<string, VendorProductPerformance>, windowDays: number) {
  if (!(await Sharing.isAvailableAsync())) throw new Error("This device can’t share files.");
  const file = new File(Paths.cache, buildVendorStockCsvFilename());
  file.create({ overwrite: true });
  // The mark at the start tells Excel the names are UTF-8.
  file.write(`\uFEFF${buildVendorStockCsv(products, performance, windowDays)}`);
  await Sharing.shareAsync(file.uri, { mimeType: "text/csv", dialogTitle: "Save stock", UTI: "public.comma-separated-values-text" });
}
