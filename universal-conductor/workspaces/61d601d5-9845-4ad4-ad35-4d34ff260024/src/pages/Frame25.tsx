import React from 'react';
import Header from '../components/layouts/Header';
import Footer from '../components/layouts/Footer';
import StoreCard from '../components/StoreCard';

const stores = [
  {
    city: 'SEATTLE',
    location: 'University Village',
    image: 'https://images.unsplash.com/photo-1542665952-14513db15293?w=800&auto=format&fit=crop',
  },
  {
    city: 'SAN FRANCISCO',
    location: 'Valencia Street, San Francisco',
    image: 'https://images.unsplash.com/photo-1521791136064-7986c2923216?w=800&auto=format&fit=crop',
  },
  {
    city: 'PALO ALTO',
    location: 'Stanford',
    image: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=800&auto=format&fit=crop',
  },
  {
    city: 'LOS ANGELES',
    location: 'Abbot Kinney',
    image: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800&auto=format&fit=crop',
  },
  {
    city: 'BOSTON',
    location: 'Seaport',
    image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&auto=format&fit=crop',
  },
  {
    city: 'NEW YORK',
    location: 'Prince Street, New York',
    image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&auto=format&fit=crop',
  },
  {
    city: 'BROOKLYN',
    location: 'Williamsburg',
    image: 'https://images.unsplash.com/photo-1517502884422-41eaead166d4?w=800&auto=format&fit=crop',
  },
  {
    city: 'KING OF PRUSSIA',
    location: 'King of Prussia',
    image: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop',
  },
  {
    city: 'GEORGETOWN',
    location: 'Georgetown',
    image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&auto=format&fit=crop',
  },
];

const Frame25 = () => {
  return (
    <div className="min-h-screen flex flex-col font-sans text-[#262626]">
      <Header />
      
      <main className="flex-grow w-full flex flex-col items-center py-[30px] px-[35px] lg:px-[68px]">
        {/* Title Section */}
        <section className="w-full max-w-[1264px] flex flex-col items-center gap-[16px] mb-[64px]">
          <h1 className="text-[32px] font-normal text-[#000000] text-center leading-[1.25em]">
            Stores
          </h1>
          <p className="text-[16px] font-normal text-[#000000] text-center tracking-[0.04em]">
            Find one of our 11 stores nearest you.
          </p>
        </section>

        {/* Stores Grid */}
        <section className="w-full max-w-[1264px] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-[30px] gap-y-[64px]">
          {stores.map((store, index) => (
            <StoreCard 
              key={`${store.city}-${index}`}
              city={store.city}
              location={store.location}
              image={store.image}
            />
          ))}
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Frame25;
