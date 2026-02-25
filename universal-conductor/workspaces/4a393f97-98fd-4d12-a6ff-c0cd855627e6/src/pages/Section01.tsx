import React, { useState } from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SectionWrapper from '../components/SectionWrapper';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Star, Truck, RefreshCw, Gift, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

const Section01 = () => {
  const [selectedSize, setSelectedSize] = useState('M');
  const [selectedColor, setSelectedColor] = useState('blue'); // blue corresponds to 'Black / Olive' in design

  const images = [
    {
      src: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800&auto=format',
      tag: '30% off',
    },
    {
      src: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&auto=format',
    },
    {
      src: 'https://images.unsplash.com/photo-1544022613-e87ce71c8599?w=800&auto=format',
    },
    {
      src: 'https://images.unsplash.com/photo-1520975916090-3105956dac52?w=800&auto=format',
    },
    {
      src: 'https://images.unsplash.com/photo-1505022610485-0249ba5b3675?w=800&auto=format',
    },
    {
      src: 'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?w=800&auto=format',
    },
  ];

  const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />

      <main className="flex-grow">
        <SectionWrapper className="px-4 md:px-[80px] py-[30px]">
          <div className="flex flex-col lg:flex-row gap-[24px]">
            {/* Left: Image Gallery */}
            <div className="flex-1 flex flex-col gap-[8px]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-[8px]">
                {images.map((img, idx) => (
                  <div key={idx} className="relative aspect-[3/4] md:h-[508px] overflow-hidden bg-[#F5F4F4]">
                    <img
                      src={img.src}
                      alt={`Product view ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    {img.tag && (
                      <div className="absolute top-2 left-2 bg-white px-[6px] py-[4px] flex items-center justify-center">
                        <span className="text-[12px] font-normal leading-tight text-[#D0021B] uppercase tracking-wider">
                          {img.tag}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Product Info */}
            <div className="w-full lg:w-[384px] flex flex-col">
              {/* Breadcrumbs */}
              <div className="pb-[16px] border-b border-[#DDDBDC] mb-[18px]">
                <p className="text-[12px] leading-[1.33] text-[#737373] mb-1">
                  Men / Outerwear - Jackets & Coats
                </p>
                <div className="flex justify-between items-start gap-2">
                  <h1 className="text-[24px] leading-[1.38] text-[#000000] font-normal">
                    The ReWool® Oversized Shirt Jacket
                  </h1>
                  <div className="flex items-center gap-1 mt-1">
                    <span className="text-[24px] leading-[1.38] text-[#737373] line-through">$238</span>
                    <span className="text-[24px] leading-[1.38] text-[#000000]">$167</span>
                  </div>
                </div>
                
                {/* Rating */}
                <div className="flex items-center gap-[10px] mt-2">
                  <div className="flex items-center gap-[4px]">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} size={12} className="fill-[#262626] text-[#262626]" />
                    ))}
                  </div>
                  <span className="text-[12px] leading-[1.33] text-[#737373]">
                    5.0 (2 Reviews)
                  </span>
                </div>
              </div>

              {/* Color Selection */}
              <div className="py-[18px] flex flex-col gap-[10px]">
                <div className="flex gap-[4px] text-[12px] leading-[1.33]">
                  <span className="font-semibold text-[#000000]">Color</span>
                  <span className="text-[#000000]">Black / Olive</span>
                </div>
                <div className="flex gap-[12px]">
                  <button
                    onClick={() => setSelectedColor('blue')}
                    className={cn(
                      "w-8 h-8 rounded-full border border-transparent p-[2px]",
                      selectedColor === 'blue' && "border-[#000000]"
                    )}
                  >
                    <div className="w-full h-full rounded-full bg-[#113081]" />
                  </button>
                  <button
                    onClick={() => setSelectedColor('brown')}
                    className={cn(
                      "w-8 h-8 rounded-full border border-transparent p-[2px]",
                      selectedColor === 'brown' && "border-[#000000]"
                    )}
                  >
                    <div className="w-full h-full rounded-full bg-[#7D3D0E]" />
                  </button>
                </div>
              </div>

              {/* Size Selection */}
              <div className="py-[18px] flex flex-col gap-[10px]">
                <div className="flex justify-between items-center text-[12px] leading-[1.33]">
                  <span className="font-semibold text-[#000000]">Size</span>
                  <button className="underline text-[#262626]">Size Guide</button>
                </div>
                <div className="flex flex-wrap gap-[12px]">
                  {sizes.map((size) => (
                    <button
                      key={size}
                      onClick={() => setSelectedSize(size)}
                      className={cn(
                        "w-[45px] h-[40px] flex items-center justify-center border text-[12px] transition-colors",
                        selectedSize === size
                          ? "bg-[#262626] text-white border-[#262626]"
                          : "bg-[#F5F4F4] text-[#262626] border-transparent hover:border-[#DDDBDC]"
                      )}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              {/* Add to Bag */}
              <div className="py-[32px]">
                <Button 
                  className="w-full h-[48px] bg-[#262626] hover:bg-black text-white text-[14px] font-normal tracking-[0.1em] rounded-none transition-colors"
                >
                  ADD TO BAG
                </Button>
              </div>

              {/* Service Info */}
              <div className="py-[24px] border-t border-[#DDDBDC] flex flex-col gap-[24px]">
                <div className="flex items-start gap-[16px]">
                  <div className="w-[34px] h-[34px] flex items-center justify-center">
                    <Truck size={20} className="text-[#262626]" strokeWidth={1.5} />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[14px] font-semibold leading-[1.5] text-[#000000] tracking-tight">Free Shipping</span>
                    <span className="text-[12px] leading-[1.33] text-[#000000]">On all U.S. orders over $100 Learn more.</span>
                  </div>
                </div>
                <div className="flex items-start gap-[16px]">
                  <div className="w-[34px] h-[34px] flex items-center justify-center">
                    <RefreshCw size={20} className="text-[#262626]" strokeWidth={1.5} />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[14px] font-semibold leading-[1.5] text-[#000000] tracking-tight">Easy Returns</span>
                    <span className="text-[12px] leading-[1.33] text-[#000000]">Extended returns through January 31. Returns Details.</span>
                  </div>
                </div>
                <div className="flex items-start gap-[16px]">
                  <div className="w-[34px] h-[34px] flex items-center justify-center">
                    <Gift size={20} className="text-[#262626]" strokeWidth={1.5} />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[14px] font-semibold leading-[1.5] text-[#000000] tracking-tight">Send It As A Gift</span>
                    <span className="text-[12px] leading-[1.33] text-[#000000]">Add a free personalized note during checkout.</span>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="pt-[40px] pb-[12px] border-t border-[#DDDBDC] flex flex-col gap-[16px]">
                <h3 className="text-[16px] font-semibold leading-[1.5] text-[#000000] tracking-tight">
                  Part shirt, part jacket, all style.
                </h3>
                <p className="text-[14px] leading-[1.2] text-[#000000]">
                  Meet your new chilly weather staple. The ReWool® Oversized Shirt Jacket has all the classic shirt detailing—collar, cuffs with buttons, and a shirttail hem, along with two front chest flap pockets and on-seam pockets. The sleeves are fully lined for added warmth and it’s made with a GRS-certified recycled Italian Wool and GRS-certified recycled nylon blend. Think cozy, comfy, and oh-so easy to layer. With the goal of increasing the use of recycled materials and reducing the harmful impacts of production, the Global Recycled Standard (GRS) sets requirements for third-party certification of recycled input in products—including chain of custody, social and environmental practices, and chemical restrictions.
                </p>
              </div>

              {/* Accordion-like sections */}
              <div className="border-t border-[#DDDBDC]">
                <div className="py-[20px] border-b border-[#DDDBDC] flex items-start">
                  <span className="w-[106px] text-[16px] font-semibold text-[#000000]">Model</span>
                  <p className="flex-1 text-[14px] text-[#000000]">Model is 6′2″, wearing a size M</p>
                </div>
                <div className="py-[20px] border-b border-[#DDDBDC] flex items-start">
                  <span className="w-[106px] text-[16px] font-semibold text-[#000000]">Fit</span>
                  <p className="flex-1 text-[14px] text-[#000000] whitespace-pre-line">
                    Questions about fit?{"\n"}
                    <span className="underline cursor-pointer">Contact Us</span>{"\n"}
                    <span className="underline cursor-pointer">Size Guide</span>
                  </p>
                </div>
                <div className="py-[20px] border-b border-[#DDDBDC] flex flex-col gap-[12px]">
                  <span className="text-[16px] font-semibold text-[#000000]">Sustainability</span>
                  <div className="w-full h-[63px] overflow-hidden">
                    <img 
                      src="https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800&auto=format" 
                      alt="Sustainability" 
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </SectionWrapper>
      </main>

      <Footer />
    </div>
  );
};

export default Section01;
