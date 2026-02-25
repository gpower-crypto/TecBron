import React from 'react';
import Header from '@/components/Header'; // Assuming Header.tsx is in src/components/

const Search: React.FC = () => {
  return (
    <div className="flex flex-col min-h-screen bg-white">
      <Header />
      <main className="flex-grow">
        {/* Section 01: Search Input */}
        <section className="flex flex-col items-stretch px-[326px] py-6 border-b border-solid border-200">
          <div className="flex items-center gap-2.5 p-4 bg-100 rounded-md">
            <span className="text-300 text-base font-normal">Search</span>
          </div>
          <div className="flex items-center gap-2.5 p-4 rounded-md">
            <span className="text-300 text-base font-normal">Cancel</span>
          </div>
        </section>

        {/* Section 02: Popular Categories */}
        <section className="flex flex-col items-stretch gap-4 p-8 px-[156px] border-b border-solid border-200">
          <h2 className="text-300 text-lg font-normal text-400">Popular Categories</h2>
          <div className="flex items-stretch justify-stretch gap-5">
            {/* Category Card 1 */}
            <div className="flex flex-col gap-2.5 flex-1">
              <div className="w-full h-[340px] rounded-md overflow-hidden">
                <img
                  src="/images/popular-sweaters.png" // Placeholder - replace with actual image path if available
                  alt="Women's Sweaters"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="text-400 text-base font-normal underline">Women’s Sweaters</span>
            </div>
            {/* Category Card 2 */}
            <div className="flex flex-col gap-2.5 flex-1">
              <div className="w-full h-[340px] rounded-md overflow-hidden">
                <img
                  src="/images/popular-bottom.png" // Placeholder
                  alt="Women’s Bottom"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="text-400 text-base font-normal underline">Women’s Bottom</span>
            </div>
            {/* Category Card 3 */}
            <div className="flex flex-col gap-2.5 flex-1">
              <div className="w-full h-[340px] rounded-md overflow-hidden">
                <img
                  src="/images/popular-boots.png" // Placeholder
                  alt="Women’s Boots"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="text-400 text-base font-normal underline">Women’s Boots</span>
            </div>
            {/* Category Card 4 */}
            <div className="flex flex-col gap-2.5 flex-1">
              <div className="w-full h-[340px] rounded-md overflow-hidden">
                <img
                  src="/images/popular-mens.png" // Placeholder
                  alt="Men’s Best Sellers"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="text-400 text-base font-normal underline">Men’s Best Sellers</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default Search;
