import React from 'react';
import Header from '@/components/layouts/Header';

const HeaderPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />
      
      <main className="flex-grow flex flex-col items-center justify-center p-20 text-center">
        <h1 className="text-4xl font-light tracking-tight text-[#262626] mb-4">
          Header Component Preview
        </h1>
        <p className="text-gray-500 max-w-md">
          This page demonstrates the global header component built from the Figma design. 
          It includes the promotion bar, main navigation with the logo, and the secondary navigation links.
        </p>
        
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-8 w-full max-w-6xl">
          {[1, 2, 3].map((i) => (
            <div key={i} className="aspect-[3/4] bg-gray-100 animate-pulse rounded-sm" />
          ))}
        </div>
      </main>

      <footer className="w-full py-12 border-t border-[#DDDBDC] bg-white flex flex-col items-center">
        <span className="text-[12px] text-gray-400">© 2024 Everlane Clone. All rights reserved.</span>
      </footer>
    </div>
  );
};

export default HeaderPage;
