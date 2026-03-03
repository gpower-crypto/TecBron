
import React, { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import Button from '../ui/Button';
import Logo from '../shared/Logo';
import Background from '../shared/Background';
import { useAuth } from '../../context/AuthContext';

const PublicLayout: React.FC = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  const isAuthPage = ['/login', '/signup', '/forgot-password'].includes(location.pathname);

  return (
    <div className="min-h-screen flex flex-col selection:bg-primary/30">
      <Background />
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="px-6 h-16 flex items-center justify-between">
          <Link to="/">
            <Logo />
          </Link>

          {!isAuthPage && (
            <>
              {/* Desktop Nav */}
              <nav className="hidden md:flex items-center gap-6">
                {location.pathname !== '/pricing' && (
                  <Link to="/pricing" className="text-sm font-medium text-foreground-secondary hover:text-foreground-primary transition-colors">
                    Pricing
                  </Link>
                )}
                {!isAuthenticated && (
                  <>
                    <Link to="/login">
                      <Button variant="ghost" size="sm" className="text-sm font-medium">Login</Button>
                    </Link>
                    <Link to="/signup">
                      <Button size="sm" className="h-9 text-sm font-bold">Get Started</Button>
                    </Link>
                  </>
                )}
                {isAuthenticated && (
                  <Link to="/home">
                    <Button size="sm" className="h-9 text-sm font-bold">Go to Dashboard</Button>
                  </Link>
                )}
              </nav>

              {/* Mobile Menu Toggle */}
              <button
                className="md:hidden p-2 text-foreground-secondary"
                onClick={() => setIsMenuOpen(!isMenuOpen)}
              >
                {isMenuOpen ? <X /> : <Menu />}
              </button>
            </>
          )}
        </div>

        {/* Mobile Nav */}
        {!isAuthPage && isMenuOpen && (
          <div className="md:hidden absolute top-16 left-0 w-full bg-background border-b border-border p-4 space-y-4 animate-in fade-in slide-in-from-top-2">
            {location.pathname !== '/pricing' && (
              <Link to="/pricing" className="block text-lg font-medium text-foreground-secondary py-2" onClick={() => setIsMenuOpen(false)}>
                Pricing
              </Link>
            )}
            <div className="flex flex-col gap-2 pt-4 border-t border-border">
              {!isAuthenticated && (
                <>
                  <Link to="/login" className="w-full" onClick={() => setIsMenuOpen(false)}>
                    <Button variant="outline" className="w-full">Login</Button>
                  </Link>
                  <Link to="/signup" className="w-full" onClick={() => setIsMenuOpen(false)}>
                    <Button className="w-full">Get Started</Button>
                  </Link>
                </>
              )}
              {isAuthenticated && (
                <Link to="/home" className="w-full" onClick={() => setIsMenuOpen(false)}>
                  <Button className="w-full">Go to Dashboard</Button>
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 flex flex-col relative z-10">
        <Outlet />
      </main>
    </div>
  );
};

export default PublicLayout;
