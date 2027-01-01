import { useCallback, useEffect, useState } from 'react';
import { apiJson } from '@/services/apiClient';
import { currentKey } from '@/services/sessionKeys';
import { useAuth } from '@/context/AuthContext';
import {
  isLoyaltyCacheFresh,
  readLoyaltyCache,
  writeLoyaltyCache,
} from '@/utils/loyaltyCache';

// Re-exported so existing callers keep working; the implementation moved to
// utils/loyaltyCache to break an AuthContext require cycle.
export { clearLoyaltyCache } from '@/utils/loyaltyCache';

export interface LoyaltyAccount {
  account_id: string;
  user_id: string;
  total_points: number;
  tier_level: 'bronze' | 'silver' | 'gold';
  tier_progress_percent: number;
  /** Null at the top level. Missing from an older server. */
  spend_to_next_level?: number | null;
  lifetime_spend: number;
  tier_upgraded_at?: string;
  benefits: {
    discount_percent: number;
    points_multiplier: number;
    free_shipping_threshold?: number;
    birthday_bonus: number;
  };
  points_value_ghs: number;
}

export interface LoyaltyTransaction {
  id: string;
  type: 'earn' | 'redeem' | 'bonus';
  points: number;
  reason: string;
  created_at: string;
}

interface LoyaltyHistoryResponse {
  transactions: LoyaltyTransaction[];
  count: number;
  limit: number;
  offset: number;
}

interface RedeemResponse {
  success: boolean;
  message?: string;
  account?: LoyaltyAccount;
  /**
   * Cash moved into the ODOS wallet by this redemption.
   *
   * Replaces `discount_amount_ghs`, which was never real: the old endpoint
   * burned the points and reported a discount no checkout code applied. Points
   * now become spendable wallet balance, so the response carries the credit
   * and the resulting balance.
   */
  cash_value_ghs?: number;
  points_redeemed?: number;
  wallet_balance?: number;
}

export function useLoyalty({ withHistory = false }: { withHistory?: boolean } = {}) {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  // Seed from cache so a revisit paints the real value on the first frame.
  const [account, setAccount] = useState<LoyaltyAccount | null>(
    () => readLoyaltyCache(userId)?.account ?? null,
  );
  const [transactions, setTransactions] = useState<LoyaltyTransaction[]>([]);
  const [loading, setLoading] = useState(() => !readLoyaltyCache(userId));
  const [error, setError] = useState<string | null>(null);

  const fetchAccount = useCallback(
    async ({ force = false }: { force?: boolean } = {}) => {
      const entry = readLoyaltyCache(userId);
      if (!force && isLoyaltyCacheFresh(entry)) {
        setAccount(entry!.account);
        setLoading(false);
        return;
      }

      try {
        setError(null);
        const next = await apiJson<LoyaltyAccount>('/loyalty/account', { accessToken: currentKey() });
        writeLoyaltyCache(userId, next);
        setAccount(next);
      } catch (err) {
        setError(err instanceof Error ? err.message : "We couldn't load your rewards.");
      } finally {
        setLoading(false);
      }
    },
    [userId],
  );

  const fetchTransactionHistory = useCallback(async (limit = 20, offset = 0) => {
    try {
      setError(null);
      const response = await apiJson<LoyaltyHistoryResponse>('/loyalty/history', {
        accessToken: currentKey(),
        query: { limit, offset },
      });
      setTransactions(response.transactions ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn't load your points history.");
    }
  }, []);

  const redeemPoints = useCallback(async (points: number) => {
    try {
      // `points` is a QUERY parameter server-side (POST /api/loyalty/redeem),
      // not a body field — sending it in the body returns 422.
      const response = await apiJson<RedeemResponse>('/loyalty/redeem', {
        method: 'POST',
        accessToken: currentKey(),
        query: { points },
      });
      if (response.success) {
        if (response.account) {
          // The cached copy is what the Account tab shows next.
          writeLoyaltyCache(userId, response.account);
          setAccount(response.account);
        }
        return {
          success: true,
          cashValue: response.cash_value_ghs,
          pointsRedeemed: response.points_redeemed,
          walletBalance: response.wallet_balance,
          message: response.message,
        };
      } else {
        return {
          success: false,
          error: response.message,
        };
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "We couldn't redeem those points.";
      return {
        success: false,
        error: message,
      };
    }
  }, [userId]);

  useEffect(() => {
    // While the login is still being restored the server can only refuse.
    if (!userId) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- marks the points as loading before asking
    void fetchAccount();
    if (withHistory) {
      void fetchTransactionHistory();
    }
  }, [fetchAccount, fetchTransactionHistory, userId, withHistory]);

  return {
    account,
    transactions,
    loading,
    /** False only while the first load for this user is still in flight. */
    hasLoaded: !loading,
    error,
    fetchAccount,
    fetchTransactionHistory,
    redeemPoints,
  };
}
