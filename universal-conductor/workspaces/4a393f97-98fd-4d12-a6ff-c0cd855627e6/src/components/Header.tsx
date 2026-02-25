import React from 'react';
import { Link } from 'react-router-dom';
import { Search, User, ShoppingCart, ArrowRight } from 'lucide-react';

const Header: React.FC = () => {
  return (
    <header className="flex flex-col w-full bg-white">
      {/* Top Bar */}
      <div className="bg-[#000000] text-white px-[30px] py-[7px] flex justify-between items-center relative min-h-[30px]">
        <div className="flex-1 flex justify-center items-center gap-[4px]">
          <span className="text-[12px] font-semibold tracking-[0.016em]">
            Get early access on launches and offers.
          </span>
          <Link to="#" className="text-[12px] font-normal underline tracking-[0.016em]">
            Sign Up For Texts
          </Link>
          <ArrowRight className="w-[14px] h-[14px]" />
        </div>
        <div className="absolute right-[30px] flex items-center gap-[12px]">
          <div className="w-[21px] h-[15px] bg-white relative">
            {/* Simple US Flag Placeholder */}
            <div className="absolute inset-0 flex flex-col">
              <div className="h-1/2 bg-[#B12537]"></div>
              <div className="h-1/2 bg-white"></div>
            </div>
            <div className="absolute top-0 left-0 w-[9px] h-[7px] bg-[#3C3C6D]"></div>
          </div>
          <span className="text-[12px] font-normal">USD</span>
        </div>
      </div>

      {/* Main Navigation */}
      <div className="flex justify-between items-center px-[68px] border-b border-[#DDDBDC] relative h-[64px]">
        <nav className="flex items-center">
          <Link to="#" className="px-[12px] py-[20px] text-[12px] font-normal text-[#262626] hover:text-black transition-colors">
            Women
          </Link>
          <Link to="#" className="px-[12px] py-[20px] text-[12px] font-normal text-[#262626] border-b-2 border-black relative top-[1px]">
            Men
          </Link>
          <Link to="#" className="px-[12px] py-[20px] text-[12px] font-normal text-[#262626] hover:text-black transition-colors">
            About
          </Link>
          <Link to="#" className="px-[12px] py-[20px] text-[12px] font-normal text-[#262626] hover:text-black transition-colors whitespace-nowrap">
            Everworld Stories
          </Link>
        </nav>

        {/* Logo */}
        <div className="absolute left-1/2 -translate-x-1/2 flex items-center">
          <Link to="/" className="text-[24px] font-bold tracking-tighter text-[#262626]">
            EVERLANE
          </Link>
        </div>

        {/* Utility Icons */}
        <div className="flex items-center gap-[0px]">
          <button className="p-[12px] text-[#262626] hover:opacity-70 transition-opacity">
            <Search className="w-[16px] h-[16px]" />
          </button>
          <button className="p-[12px] text-[#262626] hover:opacity-70 transition-opacity">
            <User className="w-[16px] h-[16px]" />
          </button>
          <button className="p-[12px] text-[#262626] hover:opacity-70 transition-opacity">
            <ShoppingCart className="w-[16px] h-[16px]" />
          </button>
        </div>
      </div>

      {/* Sub Navigation */}
      <div className="flex justify-center items-center px-[68px]">
        <nav className="flex items-center overflow-x-auto no-scrollbar">
          {['About', 'Stores', 'Factories', 'Environmental Initiatives', 'Our Carbon Commitment', 'Annual Impact Report', 'Cleaner Fashion'].map((item) => (
            <Link
              key={item}
              to="#"
              className="px-[12px] py-[20px] text-[12px] font-normal text-[#262626] hover:text-black transition-colors whitespace-nowrap"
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
