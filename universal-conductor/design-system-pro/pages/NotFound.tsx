
import React from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/ui/Button';
import Logo from '../components/shared/Logo';
import { useAuth } from '../context/AuthContext';

const NotFound: React.FC = () => {
  const { isAuthenticated } = useAuth();
  
  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] text-center p-6 animate-in fade-in zoom-in-95 duration-300">
      <Logo className="mb-12 scale-150" />
      <h1 className="text-[12rem] font-black text-foreground-tertiary opacity-10 select-none leading-none absolute pointer-events-none">404</h1>
      <h2 className="text-4xl font-bold mb-4 relative z-10">Page not found</h2>
      <p className="text-foreground-secondary mb-8 max-w-md mx-auto relative z-10">
        The page you're looking for doesn't exist or has been moved.
      </p>
      <Link to={isAuthenticated ? "/home" : "/"} className="relative z-10">
        <Button size="lg" className="px-10 font-bold">Go Home</Button>
      </Link>
    </div>
  );
};

export default NotFound;
