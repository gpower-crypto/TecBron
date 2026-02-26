import React from 'react';
import { Link } from 'react-router-dom';

const products = [
  {
    id: 'rec-1',
    image: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?q=80&w=1000&auto=format&fit=crop',
    title: 'The Organic Cotton Tee',
    price: 30,
    color: 'White',
  },
  {
    id: 'rec-2',
    image: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?q=80&w=1000&auto=format&fit=crop',
    title: 'The Performance Chino',
    price: 98,
    color: 'Navy',
  },
  {
    id: 'rec-3',
    image: 'https://images.unsplash.com/photo-1594932224828-b4b059b6f6f9?q=80&w=1000&auto=format&fit=crop',
    title: 'The Cashmere Crew',
    price: 145,
    color: 'Heather Grey',
  },
  {
    id: 'rec-4',
    image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?q=80&w=1000&auto=format&fit=crop',
    title: 'The ReDown® Vest',
    price: 128,
    color: 'Black',
  },
];

const RecommendedProducts: React.FC = () => {
  return (
    <section className="w-full py-[80px] border-t border-[#DDDBDC]">
      <div className="max-w-[1400px] mx-auto px-[20px] lg:px-[80px]">
        <h2 className="text-[24px] font-normal mb-[40px] tracking-tight uppercase">Recommended for You</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-[20px] md:gap-[40px]">
          {products.map((product) => (
            <div key={product.id} className="group cursor-pointer">
              <div className="relative aspect-[3/4] overflow-hidden mb-[16px]">
                <img 
                  src={product.image} 
                  alt={product.title} 
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <button className="absolute bottom-0 left-0 right-0 bg-white/90 backdrop-blur-sm py-[12px] translate-y-full group-hover:translate-y-0 transition-transform duration-300 text-[12px] font-semibold uppercase tracking-wider">
                  Quick Add
                </button>
              </div>
              <h3 className="text-[14px] font-medium text-[#000000] mb-[4px]">{product.title}</h3>
              <p className="text-[14px] text-[#737373] mb-[4px]">{product.color}</p>
              <p className="text-[14px] font-semibold text-[#000000]">${product.price}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default RecommendedProducts;
