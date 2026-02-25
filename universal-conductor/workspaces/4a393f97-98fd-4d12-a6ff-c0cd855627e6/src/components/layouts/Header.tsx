import React from 'react';
import { Link } from 'react-router-dom';
import { Search, User, ShoppingCart, ArrowRight } from 'lucide-react';

const Header: React.FC = () => {
  return (
    <header className="w-full flex flex-col items-center self-stretch bg-white">
      {/* Top Bar */}
      <div className="w-full bg-black text-white px-[30px] py-[7px] flex flex-row items-center justify-center relative min-h-[32px]">
        <div className="flex flex-row items-center justify-center gap-[4px]">
          <span className="text-[12px] font-semibold tracking-[0.016em] leading-[1.33]">
            Get early access on launches and offers.
          </span>
          <Link to="/signup" className="text-[12px] underline tracking-[0.016em] leading-[1.33] hover:opacity-80 transition-opacity">
            Sign Up For Texts
          </Link>
          <ArrowRight className="w-[14px] h-[14px]" strokeWidth={1} />
        </div>
        
        {/* Currency/Region Selector */}
        <div className="absolute right-[30px] flex flex-row items-center gap-[12px]">
          <div className="w-[21px] h-[15px] bg-white relative flex items-center justify-center overflow-hidden">
             {/* Simple US Flag representation or placeholder */}
            <div className="absolute inset-0 flex flex-col">
              <div className="h-1/2 w-full bg-[#B12537]"></div>
              <div className="h-1/2 w-full bg-white"></div>
            </div>
            <div className="absolute top-0 left-0 w-[9px] h-[7px] bg-[#3C3C6D]"></div>
          </div>
          <span className="text-[12px] tracking-[0.016em] leading-[1.33]">USD</span>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="w-full border-b border-[#DDDBDC] px-[68px] flex flex-row items-center justify-between min-h-[64px] relative">
        {/* Left Side: Category Links */}
        <nav className="flex flex-row items-center h-full">
          <Link 
            to="/category/women" 
            className="px-[12px] py-[20px] text-[12px] text-[#262626] hover:text-black transition-colors"
          >
            Women
          </Link>
          <div className="relative h-full flex flex-col items-center">
            <Link 
              to="/category/men" 
              className="px-[12px] py-[20px] text-[12px] text-[#262626] font-medium"
            >
              Men
            </Link>
            <div className="absolute bottom-0 left-[12px] right-[12px] h-[2px] bg-[#262626]" />
          </div>
          <Link 
            to="/about" 
            className="px-[12px] py-[20px] text-[12px] text-[#262626] hover:text-black transition-colors"
          >
            About
          </Link>
          <Link 
            to="/stories" 
            className="px-[12px] py-[20px] text-[12px] text-[#262626] hover:text-black transition-colors"
          >
            Everworld Stories
          </Link>
        </nav>

        {/* Center: Logo */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <Link to="/" className="flex flex-row items-center gap-[1px]">
            <span className="text-[20px] font-bold tracking-[0.2em] text-[#262626]">EVERLANE</span>
          </Link>
        </div>

        {/* Right Side: Icons */}
        <div className="flex flex-row items-center gap-0">
          <button className="p-[12px] hover:bg-gray-50 rounded-full transition-colors" aria-label="Search">
            <Search className="w-[16px] h-[16px] text-[#262626]" strokeWidth={2} />
          </button>
          <button className="p-[12px] hover:bg-gray-50 rounded-full transition-colors" aria-label="User Account">
            <User className="w-[16px] h-[16px] text-[#262626]" strokeWidth={2} />
          </button>
          <button className="p-[12px] hover:bg-gray-50 rounded-full transition-colors" aria-label="Shopping Cart">
            <ShoppingCart className="w-[16px] h-[16px] text-[#262626]" strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* Sub Navigation Bar */}
      <div className="w-full flex flex-row items-center justify-center border-b border-[#DDDBDC] md:border-none">
        <nav className="flex flex-row flex-wrap items-center justify-center">
          {[
            'About',
            'Stores',
            'Factories',
            'Environmental Initiatives',
            'Our Carbon Commitment',
            'Annual Impact Report',
            'Cleaner Fashion'
          ].map((item) => (
            <Link
              key={item}
              to={`/${item.toLowerCase().replace(/\s+/g, '-')}`}
              className="px-[12px] py-[20px] text-[12px] text-[#262626] whitespace-nowrap hover:underline underline-offset-4 transition-all"
            >
              {item}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
};

export default Header;
