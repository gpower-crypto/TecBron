import React from "react";
import { Link } from "react-router-dom";

// Import existing shadcn/ui components
import { Button } from "@/components/ui/button";

// Import custom components
import Logo from "./Logo"; // Assuming Logo is in the same directory or adjust path

// Placeholder for icon components - replace with actual imports if available
const MagnifyingGlassIcon: React.FC = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M11.1001 2.66663C11.1001 2.34781 10.9771 2.03108 10.7554 1.75535C10.5337 1.47962 10.2335 1.26663 9.86677 1.1333C9.49997 0.999967 9.08114 0.944455 8.68114 0.972201C8.28114 0.999947 7.90231 1.11112 7.55564 1.30555"
      stroke="#262626"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <path
      d="M11.1001 2.66663C11.1001 2.34781 10.9771 2.03108 10.7554 1.75535C10.5337 1.47962 10.2335 1.26663 9.86677 1.1333C9.49997 0.999967 9.08114 0.944455 8.68114 0.972201C8.28114 0.999947 7.90231 1.11112 7.55564 1.30555"
      stroke="#262626"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <path
      d="M5.33337 5.33337C5.33337 5.33337 11.1001 5.33337 11.1001 5.33337"
      stroke="#262626"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <path
      d="M5.33337 5.33337C5.33337 5.33337 11.1001 5.33337 11.1001 5.33337"
      stroke="#262626"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
);

const UserIcon: React.FC = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M8 10.6667C9.42444 10.6667 10.6667 9.42444 10.6667 8C10.6667 6.57556 9.42444 5.33337 8 5.33337C6.57556 5.33337 5.33337 6.57556 5.33337 8C5.33337 9.42444 6.57556 10.6667 8 10.6667Z"
      stroke="#262626"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <path
      d="M11.1001 11.1C10.1778 12.2889 8.99114 13.0222 8 13.0222C7.00886 13.0222 5.8222 12.2889 4.89995 11.1"
      stroke="#262626"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
);

const ShoppingCartIcon: React.FC = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M14.6667 4.66663H3.33337L4.33337 2.66663H11.1L12.4334 4.66663"
      stroke="#262626"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <path
      d="M5.33337 13.3333C5.33337 14.0667 4.73337 14.6667 4 14.6667C3.26667 14.6667 2.66667 14.0667 2.66667 13.3333"
      stroke="#262626"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <path
      d="M13.3334 13.3333C13.3334 14.0667 12.7334 14.6667 12.0001 14.6667C11.2667 14.6667 10.6667 14.0667 10.6667 13.3333"
      stroke="#262626"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <path
      d="M3.33337 4.66663L1.33337 11.1H14.6667L12.6667 4.66663"
      stroke="#262626"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
);

const HeaderNav: React.FC = () => {
  return (
    <nav className="flex justify-between items-center px-8 py-5 border-b border-gray-200">
      <div className="flex items-center gap-3">
        {/* Logo Component */}
        <div className="flex items-center justify-center w-[127.62px] h-[14px]">
          {/* Placeholder for Logo - replace with actual Logo component */}
          <svg width="128" height="14" viewBox="0 0 128 14" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M49.52 0H61.75L49.52 14H37.29L49.52 0Z" fill="#262626"/>
            <path d="M98.32 0.0117188L110.77 13.9883L98.32 0.0117188Z" fill="#262626"/>
            <path d="M32.82 0.03125L43.85 13.9531L32.82 0.03125Z" fill="#262626"/>
            <path d="M116.59 0.0703125L127.63 13.9531L116.59 0.0703125Z" fill="#262626"/>
            <path d="M0 0.0546875L11.06 13.9375L0 0.0546875Z" fill="#262626"/>
            <path d="M80.2 -0.0117188L94.14 14.0117L80.2 -0.0117188Z" fill="#262626"/>
            <path d="M14.91 0.0117188L28.93 13.9999L14.91 0.0117188Z" fill="#262626"/>
            <path d="M67.05 0.0546875L77.14 13.9375L67.05 0.0546875Z" fill="#262626"/>
          </svg>
        </div>
        <div className="flex gap-3">
          {/* Navigation Tabs */}
          <Link to="/women" className="text-gray-500 hover:text-gray-800 text-sm py-2 px-3">Women</Link>
          <Link to="/men" className="text-gray-500 hover:text-gray-800 text-sm py-2 px-3 font-bold">Men</Link>
          <Link to="/about" className="text-gray-500 hover:text-gray-800 text-sm py-2 px-3">About</Link>
          <Link to="/stories" className="text-gray-500 hover:text-gray-800 text-sm py-2 px-3">Everworld Stories</Link>
        </div>
      </div>
      <div className="flex items-center gap-4">
        {/* Icons */}
        <MagnifyingGlassIcon />
        <UserIcon />
        <ShoppingCartIcon />
      </div>
    </nav>
  );
};

export default HeaderNav;
