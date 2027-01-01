import { useAuth } from "@/context/AuthContext";
import { fetchCustomerWalletRequest, type CustomerWallet } from "@/hooks/useOrders";
import {
  savedAddresses,
  savedPayments,
  type Address,
  type AddPaymentInput,
  type PaymentMethod,
} from "@/services/savedDetails";
import { currentKey } from "@/services/sessionKeys";
import { buildWalletPaymentMethod, WALLET_CHECKOUT_PAYMENT_ID } from "@/utils/checkoutPayment";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type { Address, MomoNetwork, PaymentMethod, PaymentType } from "@/services/savedDetails";

type ProfileContextType = {
  addresses: Address[];
  paymentMethods: PaymentMethod[];
  checkoutAddressId: string | null;
  checkoutPaymentId: string | null;
  checkoutVoucherCode: string | null;
  customerWallet: CustomerWallet | null;
  isSyncingProfileData: boolean;
  isLoadingProfileData: boolean;
  /** What went wrong the last time. What was read before that is still here. */
  profileDataError: unknown;
  defaultAddress: Address | null;
  defaultPayment: PaymentMethod | null;
  selectedAddress: Address | null;
  selectedPayment: PaymentMethod | null;
  addAddress: (address: Omit<Address, "id">) => Promise<string | null>;
  updateAddress: (id: string, address: Partial<Address>) => Promise<void>;
  removeAddress: (id: string) => Promise<void>;
  setDefaultAddress: (id: string) => Promise<void>;
  addPayment: (payment: AddPaymentInput) => Promise<string | null>;
  removePayment: (id: string) => Promise<void>;
  setDefaultPayment: (id: string) => Promise<void>;
  setCheckoutAddressId: (id: string | null) => void;
  setCheckoutPaymentId: (id: string | null) => void;
  setCheckoutVoucherCode: (code: string | null) => void;
  clearCheckoutSelection: () => void;
  refreshProfileData: () => Promise<void>;
};

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

/** Puts a saved thing in the list. The default comes first, and there is only one. */
function place<T extends { id: string; isDefault?: boolean }>(list: T[], saved: T): T[] {
  const known = list.some((item) => item.id === saved.id);
  const next = known ? list.map((item) => (item.id === saved.id ? saved : item)) : [...list, saved];
  return next
    .map((item) => (saved.isDefault && item.id !== saved.id ? { ...item, isDefault: false } : item))
    .sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
}

export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const { user, accessToken } = useAuth();
  const userId = user?.id ?? null;
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [checkoutAddressId, setCheckoutAddressId] = useState<string | null>(null);
  const [checkoutPaymentId, setCheckoutPaymentId] = useState<string | null>(null);
  const [checkoutVoucherCode, setCheckoutVoucherCode] = useState<string | null>(null);
  const [customerWallet, setCustomerWallet] = useState<CustomerWallet | null>(null);
  const [isSyncingProfileData, setIsSyncingProfileData] = useState(false);
  const [profileDataError, setProfileDataError] = useState<unknown>(null);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const isLoadingProfileData = userId !== null && loadedFor !== userId;

  const defaultAddress = useMemo(
    () => addresses.find((address) => address.isDefault) ?? addresses[0] ?? null,
    [addresses],
  );
  const walletPayment = useMemo(() => buildWalletPaymentMethod(customerWallet), [customerWallet]);
  const defaultPayment = useMemo(
    () => paymentMethods.find((payment) => payment.isDefault) ?? paymentMethods[0] ?? walletPayment,
    [paymentMethods, walletPayment],
  );
  const selectedAddress = useMemo(
    () => addresses.find((address) => address.id === checkoutAddressId) ?? defaultAddress,
    [addresses, checkoutAddressId, defaultAddress],
  );
  const selectedPayment = useMemo(() => {
    if (checkoutPaymentId === WALLET_CHECKOUT_PAYMENT_ID) return walletPayment;
    return paymentMethods.find((payment) => payment.id === checkoutPaymentId) ?? defaultPayment;
  }, [checkoutPaymentId, defaultPayment, paymentMethods, walletPayment]);

  const clearCheckoutSelection = useCallback(() => {
    setCheckoutAddressId(null);
    setCheckoutPaymentId(null);
    setCheckoutVoucherCode(null);
  }, []);

  const refreshProfileData = useCallback(async () => {
    if (!userId || !accessToken) return;
    setIsSyncingProfileData(true);
    const [people, payments, wallet] = await Promise.allSettled([
      savedAddresses.list(accessToken),
      savedPayments.list(accessToken),
      fetchCustomerWalletRequest(accessToken),
    ]);
    // Someone else may have logged in while this was on its way.
    if (currentKey() !== accessToken) return;
    if (people.status === "fulfilled") setAddresses(people.value);
    if (payments.status === "fulfilled") setPaymentMethods(payments.value);
    if (wallet.status === "fulfilled") setCustomerWallet(wallet.value);
    const failed = [people, payments, wallet].find((answer) => answer.status === "rejected");
    setProfileDataError(failed?.status === "rejected" ? (failed.reason ?? new Error("failed")) : null);
    setIsSyncingProfileData(false);
    setLoadedFor(userId);
  }, [accessToken, userId]);

  useEffect(() => {
    // Nothing of the last person's may be seen by the next.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- runs once, when someone else is logged in
    setAddresses([]);
    setPaymentMethods([]);
    setCustomerWallet(null);
    setProfileDataError(null);
    setIsSyncingProfileData(false);
    setLoadedFor(null);
    clearCheckoutSelection();
    void refreshProfileData();
  }, [clearCheckoutSelection, refreshProfileData]);

  const addAddress = useCallback(
    async (address: Omit<Address, "id">) => {
      if (!accessToken) return null;
      const saved = await savedAddresses.add(accessToken, address);
      setAddresses((current) => place(current, saved));
      return saved.id;
    },
    [accessToken],
  );

  const updateAddress = useCallback(
    async (id: string, address: Partial<Address>) => {
      if (!accessToken) return;
      const saved = await savedAddresses.change(accessToken, id, address);
      setAddresses((current) => place(current, saved));
    },
    [accessToken],
  );

  const removeAddress = useCallback(
    async (id: string) => {
      if (!accessToken) return;
      await savedAddresses.remove(accessToken, id);
      setAddresses((current) => current.filter((item) => item.id !== id));
      setCheckoutAddressId((current) => (current === id ? null : current));
      // The server picks the next default.
      await refreshProfileData();
    },
    [accessToken, refreshProfileData],
  );

  const setDefaultAddress = useCallback(
    async (id: string) => {
      if (!accessToken) return;
      const saved = await savedAddresses.makeDefault(accessToken, id);
      setAddresses((current) => place(current, saved));
    },
    [accessToken],
  );

  const addPayment = useCallback(
    async (payment: AddPaymentInput) => {
      if (!accessToken) return null;
      const saved = await savedPayments.add(accessToken, payment);
      setPaymentMethods((current) => place(current, saved));
      return saved.id;
    },
    [accessToken],
  );

  const removePayment = useCallback(
    async (id: string) => {
      if (!accessToken) return;
      await savedPayments.remove(accessToken, id);
      setPaymentMethods((current) => current.filter((item) => item.id !== id));
      setCheckoutPaymentId((current) => (current === id ? null : current));
      await refreshProfileData();
    },
    [accessToken, refreshProfileData],
  );

  const setDefaultPayment = useCallback(
    async (id: string) => {
      if (!accessToken) return;
      const saved = await savedPayments.makeDefault(accessToken, id);
      setPaymentMethods((current) => place(current, saved));
    },
    [accessToken],
  );

  const value = useMemo<ProfileContextType>(
    () => ({
      addresses,
      paymentMethods,
      checkoutAddressId,
      checkoutPaymentId,
      checkoutVoucherCode,
      customerWallet,
      isSyncingProfileData,
      isLoadingProfileData,
      profileDataError,
      defaultAddress,
      defaultPayment,
      selectedAddress,
      selectedPayment,
      addAddress,
      updateAddress,
      removeAddress,
      setDefaultAddress,
      addPayment,
      removePayment,
      setDefaultPayment,
      setCheckoutAddressId,
      setCheckoutPaymentId,
      setCheckoutVoucherCode,
      clearCheckoutSelection,
      refreshProfileData,
    }),
    [
      addresses,
      paymentMethods,
      checkoutAddressId,
      checkoutPaymentId,
      checkoutVoucherCode,
      customerWallet,
      isSyncingProfileData,
      isLoadingProfileData,
      profileDataError,
      defaultAddress,
      defaultPayment,
      selectedAddress,
      selectedPayment,
      addAddress,
      updateAddress,
      removeAddress,
      setDefaultAddress,
      addPayment,
      removePayment,
      setDefaultPayment,
      clearCheckoutSelection,
      refreshProfileData,
    ],
  );

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile() {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error("useProfile must be used within ProfileProvider");
  return ctx;
}
