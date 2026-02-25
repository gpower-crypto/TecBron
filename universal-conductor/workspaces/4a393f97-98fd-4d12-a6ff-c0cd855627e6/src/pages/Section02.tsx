import React from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ProductCard from '../components/ProductCard';
import SectionWrapper from '../components/SectionWrapper';

const Section02 = () => {
  const products = [
    {
      id: 1,
      image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800&auto=format',
      title: 'The Waffle Long-Sleeve Crew',
      price: '$60',
      originalPrice: '$60',
      color: 'Bone',
    },
    {
      id: 2,
      image: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800&auto=format',
      title: 'The Waffle Long-Sleeve Crew',
      price: '$60',
      originalPrice: '$60',
      color: 'Bone',
    },
    {
      id: 3,
      image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=800&auto=format',
      title: 'The Waffle Long-Sleeve Crew',
      price: '$60',
      originalPrice: '$60',
      color: 'Bone',
    },
    {
      id: 4,
      image: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=800&auto=format',
      title: 'The Waffle Long-Sleeve Crew',
      price: '$60',
      originalPrice: '$60',
      color: 'Bone',
    },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <Header />
      <main className="flex-grow">
        <SectionWrapper className="py-[64px] px-[20px] md:px-[60px] lg:px-[196px]">
          <div className="flex flex-col gap-[8px]">
            <h2 className="text-[16px] font-semibold leading-[1.5] tracking-[0.0125em] text-[#262626]">
              Recommended Products
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[24px] mt-[8px]">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  image={product.image}
                  title={product.title}
                  price={product.price}
                  originalPrice={product.originalPrice}
                  color={product.color}
                />
              ))}
            </div>
          </div>
        </SectionWrapper>
      </main>
      <Footer />
    </div>
  );
};

export default Section02;
