import React, { useState } from 'react';
import { ShoppingBag, Search, User, Menu, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet";

const Header: React.FC = () => {
  const navItems = ['Women', 'Men', 'About', 'Sustainability'];

  return (
    <header className="sticky top-0 z-[200] w-full bg-white/80 backdrop-blur-md border-b border-[#DDDBDC]">
      <div className="max-w-[1400px] mx-auto px-[20px] lg:px-[80px] h-[72px] flex items-center justify-between">
        {/* Mobile Menu */}
        <div className="lg:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <button className="p-2 -ml-2 hover:bg-black/5 rounded-full transition-colors" aria-label="Open menu">
                <Menu className="w-6 h-6" />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[300px] sm:w-[400px] p-0 border-r border-[#DDDBDC]">
              <div className="flex flex-col h-full bg-white">
                <div className="flex items-center px-[20px] h-[72px] border-b border-[#DDDBDC]">
                  <Link to="/" className="text-[20px] font-bold tracking-tighter uppercase">
                    EVERLANE
                  </Link>
                </div>
                <nav className="flex flex-col py-[10px]">
                  {navItems.map((item) => (
                    <SheetClose asChild key={item}>
                      <Link 
                        to="#" 
                        className="px-[20px] py-[18px] text-[15px] font-medium uppercase tracking-[0.1em] border-b border-[#F5F5F5] hover:bg-[#F5F5F5] transition-colors"
                      >
                        {item}
                      </Link>
                    </SheetClose>
                  ))}
                  <SheetClose asChild>
                    <Link 
                      to="#" 
                      className="px-[20px] py-[18px] text-[15px] font-medium uppercase tracking-[0.1em] border-b border-[#F5F5F5] hover:bg-[#F5F5F5] transition-colors flex items-center gap-3"
                    >
                      <User className="w-5 h-5" strokeWidth={1.5} />
                      Account
                    </Link>
                  </SheetClose>
                </nav>
              </div>
            </SheetContent>
          </Sheet>
        </div>

        {/* Logo */}
        <Link to="/" className="text-[24px] font-bold tracking-tighter hover:opacity-80 transition-opacity uppercase">
          EVERLANE
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-[32px]">
          {navItems.map((item) => (
            <Link 
              key={item} 
              to="#" 
              className="text-[13px] font-medium uppercase tracking-[0.1em] hover:text-[#737373] transition-colors"
            >
              {item}
            </Link>
          ))}
        </nav>

        {/* Icons */}
        <div className="flex items-center gap-[4px] sm:gap-[20px]">
          <button className="p-2 hover:text-[#737373] transition-colors" aria-label="Search">
            <Search className="w-5 h-5" strokeWidth={1.5} />
          </button>
          <button className="hidden sm:block p-2 hover:text-[#737373] transition-colors" aria-label="Profile">
            <User className="w-5 h-5" strokeWidth={1.5} />
          </button>
          <Link to="/cart" className="relative p-2 hover:text-[#737373] transition-colors" aria-label="Cart">
            <ShoppingBag className="w-5 h-5" strokeWidth={1.5} />
            <span className="absolute top-1 right-1 bg-[#262626] text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
              2
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
};

export default Header;
