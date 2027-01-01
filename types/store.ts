export type ManagedStoreStatus = "draft" | "active" | "inactive" | "suspended";

export type VendorProductStatus =
  | "pending"
  | "active"
  | "hidden"
  | "suspended"
  | "out_of_stock";

export type VendorVoucherAvailability = "auto" | "claim" | "assigned";
export type VendorVoucherDiscountType = "percent" | "fixed" | "free_shipping";

export type BusinessOffering = "products" | "services";
export type StoreVerificationStatus = "unverified" | "pending" | "verified";

export type ManagedStoreProfile = {
  id: string;
  vendorId: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  marketId?: string | null;
  location?: string | null;
  phone?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  instagramUrl?: string | null;
  facebookUrl?: string | null;
  tiktokUrl?: string | null;
  twitterUrl?: string | null;
  whatsappUrl?: string | null;
  websiteUrl?: string | null;
  region: string;
  city: string;
  bannerImage?: string | null;
  logoImage?: string | null;
  audienceSlugs?: string[] | null;
  status: ManagedStoreStatus;
  isOnVacation?: boolean;
  vacationMessage?: string | null;
  businessHours?: Record<string, { open?: string; close?: string; closed?: boolean }> | null;
  email?: string | null;
  /** Whether phone, email and WhatsApp show on the public store page. */
  contactPublic: boolean;
  /** When the seller last saved these details. Until then they stay private. */
  contactConfirmedAt?: string | null;
  offerings: BusinessOffering[];
  providerVerification: string;
  verificationStatus: StoreVerificationStatus;
  verifiedAt?: string | null;
  hasBusinessCertificate: boolean;
};

/**
 * The API replaces the whole record: a link, phone, pin or market left out of a
 * save is cleared. So the fields it would clear are required here.
 */
export type ManagedStoreUpdateInput = {
  name: string;
  description: string;
  category: string;
  marketId: string;
  location: string;
  phone: string;
  latitude: number | null;
  longitude: number | null;
  instagramUrl: string;
  facebookUrl: string;
  tiktokUrl: string;
  twitterUrl: string;
  whatsappUrl: string;
  websiteUrl: string;
  region: string;
  city: string;
  bannerImage?: string;
  logoImage?: string;
  audienceSlugs: string[];
  isOnVacation?: boolean;
  vacationMessage: string | null;
  businessHours?: Record<string, { open?: string; close?: string; closed?: boolean }> | null;
  /** "" clears it. */
  email: string;
  contactPublic: boolean;
};

/** Once packed: fits a backpack, a delivery box, or needs a car. Decides which rider can carry it. */
export type PackageSize = "small" | "medium" | "large";

export type VendorProductInput = {
  name: string;
  description: string;
  category: string;
  categorySlug?: string;
  subcategory?: string;
  price: number;
  oldPrice?: number;
  stock: number;
  reservedStock?: number;
  availableStock?: number;
  imageKey?: string;
  imageUrl?: string;
  imageUris?: string[];
  placementTags?: string[];
  colorOptions?: string[];
  sizeOptions?: string[];
  specifications?: string[];
  isReturnable?: boolean;
  packageSize?: PackageSize;
  isNegotiable?: boolean;
  /** The seller's private floor. Never shown to shoppers. */
  minAcceptablePrice?: number;
  negotiationMaxQuantity?: number;
  negotiationNote?: string;
};

/** The parts of a product being changed. A part left out is left alone. */
export type VendorProductChanges = {
  name?: string;
  description?: string;
  category?: string;
  categorySlug?: string;
  subcategory?: string;
  price?: number;
  /** Null takes the discount off. */
  oldPrice?: number | null;
  stock?: number;
  /** The count they were looking at, so a sale made since is not undone. */
  stockWas?: number;
  colorOptions?: string[];
  sizeOptions?: string[];
  specifications?: string[];
  isReturnable?: boolean;
  packageSize?: PackageSize;
  negotiation?: { on: boolean; floor?: number; maxQuantity?: number; note?: string };
  /** The whole gallery in order, saved and new. */
  photos?: { uri: string; stored?: string }[];
};

export type VendorProduct = VendorProductInput & {
  id: string;
  storeId: string;
  vendorId: string;
  discount?: string;
  status: VendorProductStatus;
  image?: any;
  imageUrls?: string[];
  /** The gallery in order, with each address as the API holds it. */
  photos: { uri: string; stored?: string }[];
  createdAt: string;
  updatedAt: string;
};

export type VendorFlashSaleNomination = {
  id: string;
  eventId?: string | null;
  eventTitle?: string | null;
  eventEnded: boolean;
  productId: string;
  productTitle?: string | null;
  productImageUrl?: string | null;
  proposedPrice?: number | null;
  proposedOldPrice?: number | null;
  stockLimit?: number | null;
  unitsSold?: number | null;
  unitsRemaining?: number | null;
  maxPerUser?: number | null;
  vendorNote?: string | null;
  status: "pending" | "approved" | "rejected" | string;
  reviewNotes?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type VendorFlashSaleNominationInput = {
  productId: string;
  eventId?: string | null;
  proposedPrice?: number | null;
  proposedOldPrice?: number | null;
  stockLimit?: number | null;
  maxPerUser?: number | null;
  vendorNote?: string | null;
};

export type VendorVoucher = {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  issuerName?: string | null;
  availability: VendorVoucherAvailability;
  rewardText: string;
  discountType: "percent" | "fixed" | "free_shipping";
  discountValue: number;
  minSubtotal: number;
  maxDiscount?: number | null;
  usageLimit?: number | null;
  perUserLimit?: number | null;
  isActive: boolean;
  status: string;
  redemptionCount: number;
  uniqueUserCount: number;
  totalDiscountAmount: number;
  startsAt?: string | null;
  endsAt?: string | null;
  createdAt: string;
  approvalStatus?: string;
  reviewNotes?: string | null;
  productIds: string[] | null;
  excludedProductIds: string[] | null;
};

export type VendorVoucherInput = {
  code: string;
  title: string;
  description?: string | null;
  issuerName?: string | null;
  availability: VendorVoucherAvailability;
  discountType: VendorVoucherDiscountType;
  discountValue: number;
  minSubtotal: number;
  maxDiscount?: number | null;
  usageLimit?: number | null;
  perUserLimit?: number | null;
  isActive: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
  /** Limits the voucher to these products. Left out of a save, the limit is lost. */
  productIds?: string[] | null;
  excludedProductIds?: string[] | null;
};
