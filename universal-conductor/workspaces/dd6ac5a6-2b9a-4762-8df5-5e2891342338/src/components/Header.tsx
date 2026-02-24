import React from 'react';
import { cn } from "@/lib/utils";
import Logo from './Logo';
import IconItem from './IconItem';

/**
 * PromoBar Component (ID: 4:44)
 * The top-most black bar with promo text and currency selector.
 */
const PromoBar: React.FC = () => {
  return (
    <div 
      className="w-full bg-black text-white flex flex-row items-center justify-between"
      style={{
        // layout_TLR5CK
        padding: '7px 30px',
        gap: '4px',
      }}
    >
      {/* Left/Center Promo Text (4:67) */}
      <div className="flex-1 flex flex-row justify-center items-center gap-1">
        <span style={{
          // Text/200 - demi
          fontFamily: '"Maison Neue", sans-serif',
          fontWeight: 600,
          fontSize: '12px',
          lineHeight: '1.333em',
          letterSpacing: '0.0166em',
        }}>
          Get early access on launches and offers.
        </span>
        <a 
          href="#" 
          className="underline underline-offset-2"
          style={{
            // Text/200 underline
            fontFamily: '"Maison Neue", sans-serif',
            fontWeight: 400,
            fontSize: '12px',
            lineHeight: '1.333em',
            letterSpacing: '0.0166em',
          }}
        >
          Sign Up For Texts
        </a>
        <IconItem name="ArrowRight" size={14} color="#FFFFFF" className="ml-1" />
      </div>

      {/* Right Currency Selector (4:66) */}
      <div className="flex flex-row items-center gap-3">
        {/* US Flag Icon Placeholder (10:3469) */}
        <div className="w-[21px] h-[15px] bg-white overflow-hidden flex items-center justify-center">
           <svg width="21" height="15" viewBox="0 0 21 15" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect width="21" height="15" fill="white"/>
              <path d="M0 0H9V7H0V0Z" fill="#3C3B6E"/>
              <path d="M0 8H21V9H0V8ZM0 10H21V11H0V10ZM0 12H21V13H0V12ZM0 14H21V15H0V14ZM9 0H21V1H9V0ZM9 2H21V3H9V2ZM9 4H21V5H9V4ZM9 6H21V7H9V6Z" fill="#B22234"/>
           </svg>
        </div>
        <span style={{
          // Text/200
          fontFamily: '"Maison Neue", sans-serif',
          fontWeight: 400,
          fontSize: '12px',
          lineHeight: '1.333em',
          letterSpacing: '0.0166em',
        }}>
          USD
        </span>
      </div>
    </div>
  );
};

/**
 * MainNav Component (ID: 3:110)
 * Main navigation bar with primary categories, logo, and action icons.
 */
const MainNav: React.FC = () => {
  const navItems = [
    { label: 'Women', active: false },
    { label: 'Men', active: true },
    { label: 'About', active: false },
    { label: 'Everworld Stories', active: false },
  ];

  return (
    <div 
      className="w-full border-b border-[#DDDBDC] relative flex flex-row items-center justify-between"
      style={{
        // layout_VPADMV
        padding: '0px 68px',
        height: '56px', // Deduced from Logo height + padding
      }}
    >
      {/* Left Navigation Tabs (3:28) */}
      <div className="flex flex-row h-full">
        {navItems.map((item, idx) => (
          <div 
            key={idx} 
            className="relative flex flex-col justify-center px-3 cursor-pointer group h-full"
          >
            <span style={{
              // Text/200
              fontFamily: '"Maison Neue", sans-serif',
              fontWeight: 400,
              fontSize: '12px',
              lineHeight: '1.333em',
              color: '#262626', // 500
            }}>
              {item.label}
            </span>
            {item.active && (
              <div 
                className="absolute bottom-0 left-3 right-3 bg-[#262626]"
                style={{ height: '2px' }} // layout_N3Q04S
              />
            )}
            {!item.active && (
              <div 
                className="absolute bottom-0 left-3 right-3 bg-[#262626] scale-x-0 group-hover:scale-x-100 transition-transform duration-200"
                style={{ height: '2px' }}
              />
            )}
          </div>
        ))}
      </div>

      {/* Center Logo (3:101) */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <Logo />
      </div>

      {/* Right Action Icons (3:90) */}
      <div className="flex flex-row items-center gap-0">
        <div className="p-3 cursor-pointer hover:opacity-70 transition-opacity">
          <IconItem name="MagnifyingGlass" size={16} />
        </div>
        <div className="p-3 cursor-pointer hover:opacity-70 transition-opacity">
          <IconItem name="User" size={16} />
        </div>
        <div className="p-3 cursor-pointer hover:opacity-70 transition-opacity">
          <IconItem name="ShoppingCartSimple" size={16} />
        </div>
      </div>
    </div>
  );
};

/**
 * SubNav Component (ID: 3:138)
 * Secondary navigation bar with specific product categories.
 */
const SubNav: React.FC = () => {
  const subItems = [
    { label: 'Holiday Gifting', color: '#262626' },
    { label: 'New Arrivals', color: '#262626' },
    { label: 'Best-Sellers', color: '#262626' },
    { label: 'Clothing', color: '#262626' },
    { label: 'Tops & Sweaters', color: '#262626' },
    { label: 'Pants & Jeans', color: '#262626' },
    { label: 'Outerwear', color: '#262626' },
    { label: 'Shoes & Bags', color: '#262626' },
    { label: 'Sale', color: '#D0021B' }, // Red
  ];

  return (
    <div 
      className="w-full flex flex-row items-center justify-center border-b border-transparent"
      style={{
        // layout_9G9IZ5
        height: '52px', // Hug vertical
      }}
    >
      {subItems.map((item, idx) => (
        <a 
          key={idx} 
          href="#"
          className="px-3 py-5 hover:opacity-70 transition-opacity"
          style={{
            // Text/200
            fontFamily: '"Maison Neue", sans-serif',
            fontWeight: 400,
            fontSize: '12px',
            lineHeight: '1.333em',
            color: item.color,
          }}
        >
          {item.label}
        </a>
      ))}
    </div>
  );
};

/**
 * Header Component (ID: 4:69)
 * Full site header including promo bar, main navigation, and sub-navigation.
 */
const Header: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <header 
      className={cn("w-full flex flex-col bg-white", className)}
      style={{
        // layout_NKPEXQ
        maxWidth: '1044px',
        margin: '0 auto',
      }}
    >
      <PromoBar />
      <MainNav />
      <SubNav />
    </header>
  );
};

export default Header;
