/**
 * GlobalPaymentSuccess
 *
 * Global component that detects payment success URL parameters and shows success modal.
 * Works on any page - Settings, ProjectDetails, Dashboard, etc.
 */

import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import CreditPurchaseSuccessModal from './CreditPurchaseSuccessModal';

const API_URL = import.meta.env.VITE_API_URL || '';

const GlobalPaymentSuccess: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(false);
  const [creditInfo, setCreditInfo] = useState<{
    amount: number;
    previousBalance: number;
    newBalance: number;
  } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const paymentStatus = params.get('payment');
    const paymentType = params.get('type');

    // Check if this is a successful credit purchase
    if (paymentStatus === 'success' && paymentType === 'credits') {
      // Fetch updated balance from API
      fetchBalance();

      // Clean up URL without the payment params (so refresh doesn't show modal again)
      const newParams = new URLSearchParams(params);
      newParams.delete('payment');
      newParams.delete('type');
      const newSearch = newParams.toString();
      const newUrl = `${location.pathname}${newSearch ? `?${newSearch}` : ''}`;

      // Replace URL without reloading page
      window.history.replaceState({}, '', newUrl);
    }
  }, [location]);

  const fetchBalance = async () => {
    try {
      const { supabase } = await import('../../lib/supabase');
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) return;

      const response = await fetch(`${API_URL}/api/payment/credit-status`, {
        headers: {
          'Authorization': `Bearer ${session.access_token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        // Assume $5 was just added (we can make this dynamic later)
        const previousBalance = data.balance - 5;

        setCreditInfo({
          amount: 5,
          previousBalance: Math.max(0, previousBalance),
          newBalance: data.balance
        });
        setShowModal(true);
      }
    } catch (error) {
      console.error('Failed to fetch balance:', error);
      // Still show modal with default values
      setCreditInfo({
        amount: 5,
        previousBalance: 0,
        newBalance: 5
      });
      setShowModal(true);
    }
  };

  const handleClose = () => {
    setShowModal(false);
    setCreditInfo(null);

    // Refresh the page to update balance displays
    window.location.reload();
  };

  if (!showModal || !creditInfo) return null;

  return (
    <CreditPurchaseSuccessModal
      amount={creditInfo.amount}
      previousBalance={creditInfo.previousBalance}
      newBalance={creditInfo.newBalance}
      onClose={handleClose}
    />
  );
};

export default GlobalPaymentSuccess;
