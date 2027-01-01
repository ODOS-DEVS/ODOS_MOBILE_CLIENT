import type { BusinessOffering } from "@/types/store";
export type AppRole = "customer" | "vendor" | "admin";

export type VendorStatus =
  | "none"
  | "pending"
  | "under_review"
  | "approved"
  | "rejected"
  | "suspended";

export type VendorSessionContext = {
  accessToken: string | null;
  userId: string | null;
  fullName?: string | null;
  email?: string | null;
  phoneNumber?: string | null;
  roles?: AppRole[];
  vendorId?: string | null;
  vendorStatus?: VendorStatus;
  vendorRejectionReason?: string | null;
};

export type VendorApplication = {
  id: string;
  userId: string;
  status: VendorStatus;
  submittedAt: string;
  reviewedAt: string | null;
  rejectionReason: string | null;
  offerings: BusinessOffering[];
  businessName: string;
  businessCategory: string;
  businessDescription: string;
  phoneNumber: string;
  whatsappNumber: string | null;
  region: string;
  city: string;
  marketId: string | null;
  storeName: string;
  storeDescription: string;
  storeLocation: string;
  storeLatitude: number | null;
  storeLongitude: number | null;
  ghanaCardNumber: string;
  businessRegistrationNumber: string;
  logoImage: string | null;
  bannerImage: string | null;
  shopImage: string | null;
  serviceCategoryIds: string[];
  serviceAreas: string[];
  serviceLocationModes: string[];
  yearsExperience: number | null;
  qualifications: string[];
  hasPhysicalPremises: boolean | null;
  portfolioImages: string[];
};

export type VendorProfile = {
  id: string;
  userId: string;
  status: VendorStatus;
  businessName: string;
  businessCategory: string;
  businessDescription: string;
  phoneNumber: string;
  whatsappNumber?: string | null;
  createdAt: string;
  storeId?: string | null;
  storeName?: string | null;
  rejectionReason?: string | null;
};

export type VendorDashboardStats = {
  storeName: string;
  vendorStatus: VendorStatus;
  totalProducts: number;
  activeProducts: number;
  pendingOrders: number;
  processingOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  totalSales: number;
  todaySales: number;
  todayOrders: number;
  lowStockCount: number;
  outOfStockCount: number;
  avgRating: number | null;
  reviewCount: number;
  customerCount: number;
  currency: string;
  availableBalance: number;
  pendingWithdrawalBalance: number;
  lifetimeEarnings: number;
  totalCommission: number;
  activeVoucherCount: number;
  isOnVacation: boolean;
};

export type VendorReview = {
  id: string;
  productId: string;
  productTitle: string;
  productImageUrl?: string | null;
  rating: number;
  comment: string;
  customerName?: string | null;
  isHidden: boolean;
  createdAt: string;
  vendorReply?: string | null;
  vendorRepliedAt?: string | null;
};

export type VendorCustomer = {
  customerKey: string;
  customerName: string;
  customerPhone?: string | null;
  orderCount: number;
  totalSpent: number;
  lastOrderAt?: string | null;
  currency: string;
};

export type VendorAnalyticsPeriod = "7d" | "30d" | "90d";

const VALID_ROLES: AppRole[] = ["customer", "vendor", "admin"];
const VALID_VENDOR_STATUSES: VendorStatus[] = [
  "none",
  "pending",
  "under_review",
  "approved",
  "rejected",
  "suspended",
];

export function normalizeRoles(
  inputRoles: unknown,
  fallbackRole?: unknown,
): AppRole[] {
  const normalized = new Set<AppRole>();

  const addRole = (value: unknown) => {
    if (typeof value !== "string") {
      return;
    }

    const lowerValue = value.trim().toLowerCase() as AppRole;
    if (VALID_ROLES.includes(lowerValue)) {
      normalized.add(lowerValue);
    }
  };

  if (Array.isArray(inputRoles)) {
    inputRoles.forEach(addRole);
  } else if (typeof inputRoles === "string") {
    inputRoles.split(",").forEach(addRole);
  }

  addRole(fallbackRole);

  if (normalized.size === 0) {
    normalized.add("customer");
  }

  return Array.from(normalized);
}

export function normalizeVendorStatus(
  value: unknown,
  _roles: AppRole[] = ["customer"],
): VendorStatus {
  if (typeof value === "string") {
    const lowerValue = value.trim().toLowerCase() as VendorStatus;
    if (VALID_VENDOR_STATUSES.includes(lowerValue)) {
      return lowerValue;
    }
  }

  // Never invent "approved" from a missing/unknown status.
  return "none";
}

export function hasRole(roles: AppRole[] | undefined, role: AppRole) {
  return roles?.includes(role) ?? false;
}

export function canAccessVendorDashboard(
  roles: AppRole[] | undefined,
  vendorStatus: VendorStatus,
) {
  return hasRole(roles, "vendor") && vendorStatus === "approved";
}

export type StoreSection = {
  id: string;
  title: string;
  slug: string;
  description: string;
  coverImageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  productCount: number;
};
