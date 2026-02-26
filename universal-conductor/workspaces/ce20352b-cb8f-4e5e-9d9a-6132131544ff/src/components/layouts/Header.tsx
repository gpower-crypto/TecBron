import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { User, ShoppingBag, ArrowRight, Menu, ChevronRight } from 'lucide-react';
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const Header: React.FC = () => {
  const [isVisible, setIsVisible] = useState(true);
  const [isScrolled, setIsScrolled] = useState(false);
  const [lastScrollY, setLastScrollY] = useState(0);
  const location = useLocation();

  // Handle scroll behavior (hide/show and transparency)
  useEffect(() => {
    const controlNavbar = () => {
      if (typeof window !== 'undefined') {
        const currentScrollY = window.scrollY;
        
        // Update transparency/blur
        if (currentScrollY > 20) {
          setIsScrolled(true);
        } else {
          setIsScrolled(false);
        }

        // Update visibility (hide on scroll down, show on scroll up)
        if (currentScrollY > lastScrollY && currentScrollY > 100) {
          setIsVisible(false);
        } else {
          setIsVisible(true);
        }
        
        setLastScrollY(currentScrollY);
      }
    };

    window.addEventListener('scroll', controlNavbar);
    return () => {
      window.removeEventListener('scroll', controlNavbar);
    };
  }, [lastScrollY]);

  const navLinks = [
    { name: 'Women', path: '/women' },
    { name: 'Men', path: '/men' },
    { name: 'About', path: '/about' },
    { name: 'Everworld Stories', path: '/stories', desktopOnly: true },
  ];

  const subNavLinks = [
    { name: 'About', path: '/about' },
    { name: 'Stores', path: '/stores' },
    { name: 'Factories', path: '/factories' },
    { name: 'Environmental Initiatives', path: '/environmental-initiatives' },
    { name: 'Our Carbon Commitment', path: '/carbon-commitment' },
    { name: 'Annual Impact Report', path: '/impact-report' },
    { name: 'Cleaner Fashion', path: '/cleaner-fashion' },
  ];

  return (
    <header 
      className={cn(
        "w-full flex flex-col items-center sticky top-0 z-50 transition-all duration-500 ease-in-out",
        isVisible ? "translate-y-0" : "-translate-y-full",
        isScrolled ? "bg-white/95 backdrop-blur-md shadow-sm" : "bg-white"
      )}
    >
      {/* Top Banner */}
      <div className="w-full bg-[#000000] py-[8px] px-[15px] md:px-[30px] flex justify-center items-center relative overflow-hidden">
        <div className="flex items-center gap-[6px] animate-in fade-in slide-in-from-top duration-700">
          <span className="text-white text-[10px] md:text-[11px] font-medium leading-none tracking-[0.05em] uppercase">
            Get early access on launches and offers.
          </span>
          <Link 
            to="/signup" 
            className="text-white text-[10px] md:text-[11px] underline font-bold leading-none tracking-[0.05em] uppercase hover:text-gray-300 transition-colors"
          >
            Sign Up
          </Link>
          <ArrowRight className="w-[12px] h-[12px] text-white" />
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="w-full border-b border-[#E5E5E5] px-[15px] md:px-[20px] lg:px-[60px] flex justify-between items-center h-[50px] md:h-[64px] relative bg-white">
        
        {/* Mobile: Hamburger Menu */}
        <div className="flex md:hidden items-center">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="p-0 h-10 w-10 text-[#262626] hover:bg-transparent">
                <Menu className="w-[22px] h-[22px]" />
                <span className="sr-only">Toggle menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-full sm:max-w-[400px] p-0 flex flex-col bg-white border-r-0">
              <SheetHeader className="p-6 border-b text-left">
                <SheetTitle className="text-[14px] font-bold tracking-[0.2em] uppercase">Everlane</SheetTitle>
              </SheetHeader>
              
              <div className="flex-1 overflow-y-auto">
                <nav className="flex flex-col">
                  {navLinks.map((link) => (
                    <Link 
                      key={link.path} 
                      to={link.path} 
                      className="flex items-center justify-between px-6 py-5 text-[18px] font-medium border-b border-[#F5F5F5] hover:bg-gray-50 transition-colors"
                    >
                      {link.name}
                      <ChevronRight className="w-4 h-4 text-gray-400" />
                    </Link>
                  ))}
                </nav>

                <div className="bg-[#F9F9F9] p-6 flex flex-col gap-4">
                  <span className="text-[11px] font-bold tracking-[0.1em] uppercase text-gray-500">More from Everlane</span>
                  <nav className="flex flex-col gap-4">
                    {subNavLinks.map((link) => (
                      <Link 
                        key={link.path} 
                        to={link.path} 
                        className="text-[14px] text-[#262626] hover:text-black transition-colors"
                      >
                        {link.name}
                      </Link>
                    ))}
                  </nav>
                </div>
              </div>

              <div className="p-6 border-t mt-auto">
                <Button className="w-full bg-black text-white rounded-none h-12 text-[12px] font-bold uppercase tracking-[0.1em]">
                  Sign In
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>

        {/* Desktop: Left Nav */}
        <nav className="hidden md:flex items-center gap-[15px] lg:gap-[30px] h-full">
          {navLinks.map((link) => {
            const isActive = location.pathname === link.path;
            return (
              <Link 
                key={link.path}
                to={link.path} 
                className={cn(
                  "group relative h-full flex items-center text-[#262626] text-[11px] lg:text-[12px] font-bold leading-none tracking-[0.05em] uppercase hover:text-black transition-colors",
                  link.desktopOnly && "hidden lg:flex"
                )}
              >
                {link.name}
                <span className={cn(
                  "absolute bottom-0 left-0 right-0 h-[2px] bg-black transition-transform duration-300 origin-left",
                  isActive ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                )} />
              </Link>
            );
          })}
        </nav>

        {/* Logo */}
        <Link 
          to="/" 
          className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 transition-transform duration-300 hover:scale-105"
        >
          <span className="text-[16px] md:text-[18px] lg:text-[20px] font-bold tracking-[0.2em] lg:tracking-[0.3em] text-[#262626]">EVERLANE</span>
        </Link>

        {/* Right Icons */}
        <div className="flex items-center gap-1 md:gap-1.5 lg:gap-2">
          <button className="hidden sm:block p-[8px] md:p-[10px] text-[#262626] hover:bg-gray-100 rounded-full transition-all duration-200 active:scale-90">
            <User className="w-[18px] h-[18px] md:w-[20px] md:h-[20px]" />
          </button>
          
          <button className="p-[8px] md:p-[10px] text-[#262626] hover:bg-gray-100 rounded-full transition-all duration-200 active:scale-90 relative">
            <ShoppingBag className="w-[18px] h-[18px] md:w-[20px] md:h-[20px]" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-black rounded-full border-2 border-white" />
          </button>
        </div>
      </div>

      {/* Desktop Sub Navigation (only shown when not scrolled) */}
      <div className={cn(
        "hidden md:flex w-full justify-center items-center transition-all duration-500 overflow-hidden bg-white border-b border-[#F5F5F5]",
        isScrolled ? "h-0 opacity-0" : "h-[44px] opacity-100"
      )}>
        <nav className="flex items-center gap-[16px] lg:gap-[24px] px-4 overflow-x-auto no-scrollbar whitespace-nowrap">
          {subNavLinks.map((link) => (
            <Link 
              key={link.path}
              to={link.path} 
              className="group relative text-[#666666] text-[10px] lg:text-[11px] font-medium leading-none tracking-[0.05em] uppercase hover:text-black transition-colors"
            >
              {link.name}
              <span className="absolute -bottom-1 left-0 right-0 h-[1px] bg-black scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left" />
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
};

export default Header;
