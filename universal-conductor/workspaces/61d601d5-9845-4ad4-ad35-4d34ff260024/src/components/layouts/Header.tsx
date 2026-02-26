import React from 'react';
import { Link } from 'react-router-dom';
import { Search, User, ShoppingCart, ArrowRight, Menu } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";

const Header = () => {
  return (
    <header className="w-full flex flex-col items-center bg-white border-b border-[#DDDBDC]">
      {/* Top Bar */}
      <div className="w-full bg-[#000000] text-white py-[7px] px-[15px] md:px-[30px] flex justify-between items-center text-[10px] md:text-[12px] font-semibold tracking-wider">
        <div className="hidden md:flex flex-1" />
        <div className="flex items-center gap-[4px] justify-center flex-1">
          <span className="uppercase tracking-[0.02em] truncate">Get early access on launches and offers.</span>
          <Link to="/signup" className="underline hover:opacity-80 transition-opacity whitespace-nowrap">Sign Up For Texts</Link>
          <ArrowRight className="w-[12px] h-[12px] md:w-[14px] md:h-[14px]" />
        </div>
        <div className="hidden md:flex items-center gap-[12px] justify-end flex-1">
          <div className="flex items-center gap-[4px]">
            <div className="w-[21px] h-[15px] bg-white flex items-center justify-center overflow-hidden rounded-[2px]">
              <div className="w-full h-full bg-[#D02F44] flex flex-col">
                <div className="h-1/2 bg-[#46467F] w-1/2" />
              </div>
            </div>
            <span className="font-normal uppercase">USD</span>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <div className="w-full h-[64px] px-[20px] md:px-[68px] flex justify-between items-center relative border-b border-[#DDDBDC]">
        {/* Mobile Menu */}
        <div className="flex md:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <button className="p-2">
                <Menu className="w-6 h-6" />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[300px] sm:w-[400px]">
              <nav className="flex flex-col gap-4 mt-8">
                <Link to="/women" className="text-lg font-medium uppercase tracking-wider">Women</Link>
                <Link to="/men" className="text-lg font-medium uppercase tracking-wider">Men</Link>
                <Link to="/about" className="text-lg font-medium uppercase tracking-wider">About</Link>
                <Link to="/stories" className="text-lg font-medium uppercase tracking-wider">Everworld Stories</Link>
                <hr className="my-4" />
                <Link to="/stores" className="text-md uppercase tracking-wider">Stores</Link>
                <Link to="/factories" className="text-md uppercase tracking-wider">Factories</Link>
              </nav>
            </SheetContent>
          </Sheet>
        </div>

        <nav className="hidden md:flex items-center h-full">
          <Link to="/women" className="px-[12px] py-[20px] text-[12px] text-[#262626] hover:text-[#737373] transition-colors uppercase tracking-[0.02em]">Women</Link>
          <Link to="/men" className="px-[12px] py-[20px] text-[12px] text-[#262626] hover:text-[#737373] transition-colors uppercase tracking-[0.02em]">Men</Link>
          <div className="relative px-[12px] py-[20px] h-full flex flex-col justify-center gap-[18px]">
            <Link to="/about" className="text-[12px] text-[#262626] uppercase tracking-[0.02em]">About</Link>
            <div className="absolute bottom-0 left-[12px] right-[12px] h-[2px] bg-[#262626]" />
          </div>
          <Link to="/stories" className="px-[12px] py-[20px] text-[12px] text-[#262626] hover:text-[#737373] transition-colors uppercase tracking-[0.02em]">Everworld Stories</Link>
        </nav>

        {/* Logo */}
        <div className="absolute left-1/2 -translate-x-1/2 flex items-center">
          <Link to="/" className="text-[20px] md:text-[24px] font-bold tracking-[0.15em] md:tracking-[0.2em] text-[#262626] uppercase">
            EVERLANE
          </Link>
        </div>

        {/* Actions */}
        <div className="flex items-center">
          <button className="p-[8px] md:p-[12px] hover:bg-[#F5F4F4] transition-colors rounded-full">
            <Search className="w-[16px] h-[16px] text-[#262626]" />
          </button>
          <button className="hidden sm:block p-[12px] hover:bg-[#F5F4F4] transition-colors rounded-full">
            <User className="w-[16px] h-[16px] text-[#262626]" />
          </button>
          <button className="p-[8px] md:p-[12px] hover:bg-[#F5F4F4] transition-colors rounded-full relative">
            <ShoppingCart className="w-[16px] h-[16px] text-[#262626]" />
            <span className="absolute top-[8px] right-[8px] w-[4px] h-[4px] bg-[#262626] rounded-full" />
          </button>
        </div>
      </div>

      {/* Secondary Navigation - Hidden on mobile */}
      <div className="hidden md:flex w-full px-[68px] justify-center items-center border-b border-[#DDDBDC] overflow-x-auto no-scrollbar">
        <nav className="flex items-center whitespace-nowrap">
          <Link to="/about" className="px-[12px] py-[20px] text-[12px] text-[#262626] hover:opacity-70 transition-opacity uppercase tracking-[0.02em]">About</Link>
          <Link to="/stores" className="px-[12px] py-[20px] text-[12px] text-[#262626] hover:opacity-70 transition-opacity uppercase tracking-[0.02em] font-semibold">Stores</Link>
          <Link to="/factories" className="px-[12px] py-[20px] text-[12px] text-[#262626] hover:opacity-70 transition-opacity uppercase tracking-[0.02em]">Factories</Link>
          <Link to="/initiatives" className="px-[12px] py-[20px] text-[12px] text-[#262626] hover:opacity-70 transition-opacity uppercase tracking-[0.02em]">Environmental Initiatives</Link>
          <Link to="/carbon" className="px-[12px] py-[20px] text-[12px] text-[#262626] hover:opacity-70 transition-opacity uppercase tracking-[0.02em]">Our Carbon Commitment</Link>
          <Link to="/impact" className="px-[12px] py-[20px] text-[12px] text-[#262626] hover:opacity-70 transition-opacity uppercase tracking-[0.02em]">Annual Impact Report</Link>
          <Link to="/cleaner-fashion" className="px-[12px] py-[20px] text-[12px] text-[#262626] hover:opacity-70 transition-opacity uppercase tracking-[0.02em]">Cleaner Fashion</Link>
        </nav>
      </div>
    </header>
  );
};

export default Header;
