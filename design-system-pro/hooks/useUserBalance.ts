/**
 * useUserBalance
 *
 * Hook to fetch and monitor user's credit balance.
 * Checks balance when component mounts and provides refresh function.
 */

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

const API_URL = import.meta.env.VITE_API_URL ?? '';

export interface BalanceInfo {
  balance: number;
  tier: 'free' | 'builder' | 'pro';
  sufficient: boolean; // Whether balance >= $0.40 minimum
  isLoading: boolean;
  error: string | null;
}

export function useUserBalance() {
  const [balanceInfo, setBalanceInfo] = useState<BalanceInfo>({
    balance: 0,
    tier: 'free',
    sufficient: false,
    isLoading: true,
    error: null
  });

  const fetchBalance = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        setBalanceInfo({
          balance: 0,
          tier: 'free',
          sufficient: false,
          isLoading: false,
          error: null
        });
        return;
      }

      // Fetch user's profile to get balance
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('credit_balance, subscription_tier')
        .eq('id', session.user.id)
        .single();

      if (error) {
        throw error;
      }

      const balance = profile?.credit_balance ?? 0;
      const tier = profile?.subscription_tier ?? 'free';
      const sufficient = tier === 'pro' || balance >= 0.40;

      setBalanceInfo({
        balance,
        tier,
        sufficient,
        isLoading: false,
        error: null
      });
    } catch (err: any) {
      console.error('Failed to fetch balance:', err);
      setBalanceInfo(prev => ({
        ...prev,
        isLoading: false,
        error: err.message || 'Failed to load balance'
      }));
    }
  }, []);

  useEffect(() => {
    fetchBalance();
  }, [fetchBalance]);

  return {
    ...balanceInfo,
    refresh: fetchBalance
  };
}
