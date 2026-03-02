import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import LoadingSpinner from '../components/ui/LoadingSpinner';

/**
 * OAuth Callback Page
 *
 * Handles the redirect after OAuth authentication (Google, GitHub, etc.)
 * Supabase automatically exchanges the auth code for a session.
 */
const AuthCallback: React.FC = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Give Supabase a moment to process the OAuth callback
    const timer = setTimeout(() => {
      // Redirect to home after successful auth
      navigate('/home', { replace: true });
    }, 1000);

    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="h-screen w-screen flex flex-col items-center justify-center bg-background">
      <LoadingSpinner size="lg" />
      <p className="mt-4 text-foreground-secondary">Completing sign in...</p>
    </div>
  );
};

export default AuthCallback;
