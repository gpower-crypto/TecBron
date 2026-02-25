import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SectionWrapper from '../components/SectionWrapper';
import ProductCard from '../components/ProductCard';
import { Button } from "@/components/ui/button";
import { Star, CheckCircle, Download, Info, Filter, ChevronDown } from 'lucide-react';

const ProductDetail: React.FC = () => {
  const [selectedColor, setSelectedColor] = useState('black-olive');
  const [selectedSize, setSelectedSize] = useState('M');

  const galleryImages = [
    "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800&auto=format",
    "https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=800&auto=format",
    "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&auto=format",
    "https://images.unsplash.com/photo-1520975916090-3105956dac50?w=800&auto=format",
    "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=800&auto=format",
    "https://images.unsplash.com/photo-1488161628813-04466f872be2?w=800&auto=format"
  ];

  const recommendedProducts = [
    {
      image: "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=800&auto=format",
      title: "The Waffle Long-Sleeve Crew",
      price: "$60",
      color: "Bone"
    },
    {
      image: "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=800&auto=format",
      title: "The Waffle Long-Sleeve Crew",
      price: "$60",
      color: "Bone"
    },
    {
      image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800&auto=format",
      title: "The Waffle Long-Sleeve Crew",
      price: "$60",
      color: "Bone"
    },
    {
      image: "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800&auto=format",
      title: "The Waffle Long-Sleeve Crew",
      price: "$60",
      color: "Bone"
    }
  ];

  const reviews = [
    {
      name: "ElizabethRBklyn",
      verified: true,
      stats: {
        height: "5’9” - 5’11”",
        weight: "161 - 180 lb",
        bodyType: "Petite",
        sizePurchased: "L",
        usualSize: "L"
      },
      rating: 5,
      title: "Warm and very attractive on",
      content: "Got this to keep my husband warm on those chilly late fall days. He loves it as it not only is pretty warm but he looks good in it and he knows it.",
      date: "14 days ago"
    },
    {
      name: "Anonymous",
      verified: true,
      stats: {
        height: "5’9” - 5’11”",
        weight: "161 - 180 lb",
        bodyType: "Petite",
        sizePurchased: "L",
        usualSize: "L"
      },
      rating: 5,
      title: "Super comfy",
      content: "Great quality, warm and super comfy. Got the XL cuz I have a large back and it fits perfect. It does run a bit oversized which is good.",
      date: "14 days ago"
    }
  ];

  return (
    <div className="flex flex-col min-h-screen bg-white font-sans text-[#262626]">
      <Header />

      <main className="flex-grow">
        {/* Section 01: Product Detail */}
        <SectionWrapper className="px-4 md:px-[80px] py-[30px]">
          <div className="flex flex-col lg:flex-row gap-[24px]">
            {/* Image Gallery */}
            <div className="flex-1 grid grid-cols-2 gap-[8px]">
              {galleryImages.map((src, idx) => (
                <div key={idx} className="relative aspect-[4/5] bg-[#F5F4F4]">
                  <img src={src} alt={`Product ${idx}`} className="w-full h-full object-cover" />
                  {idx === 0 && (
                    <div className="absolute top-[8px] left-[8px] bg-white px-[6px] py-[4px] shadow-sm">
                      <span className="text-[12px] font-normal text-[#D0021B]">30% off</span>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Product Info */}
            <div className="w-full lg:w-[384px] flex flex-col gap-[1px]">
              {/* Header Info */}
              <div className="flex flex-col gap-[4px] pb-[16px] border-b border-[#DDDBDC]">
                <p className="text-[12px] font-normal text-[#737373]">Men / Outerwear - Jackets & Coats</p>
                <div className="flex justify-between items-start">
                  <h1 className="text-[24px] font-normal leading-[1.385] text-[#000000]">The ReWool® Oversized Shirt Jacket</h1>
                  <div className="flex flex-col items-end">
                    <span className="text-[24px] font-normal text-[#737373] line-through">$238</span>
                    <span className="text-[24px] font-normal text-[#000000]">$167</span>
                  </div>
                </div>
                <div className="flex items-center gap-[10px]">
                  <div className="flex items-center gap-[4px]">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-[12px] h-[12px] fill-[#262626]" />
                    ))}
                  </div>
                  <span className="text-[12px] font-normal text-[#737373]">5.0 (2 Reviews)</span>
                </div>
              </div>

              {/* Color Selection */}
              <div className="py-[18px] flex flex-col gap-[10px]">
                <div className="flex items-center gap-[12px]">
                  <span className="text-[12px] font-semibold text-[#000000]">Color</span>
                  <span className="text-[12px] font-normal text-[#000000]">Black / Olive</span>
                </div>
                <div className="flex gap-[12px]">
                  <button 
                    onClick={() => setSelectedColor('black-olive')}
                    className={`w-[32px] h-[32px] rounded-full border border-[#000000] p-[3px] flex items-center justify-center ${selectedColor === 'black-olive' ? 'ring-2 ring-black ring-offset-2' : ''}`}
                  >
                    <div className="w-full h-full rounded-full bg-[#113081]"></div>
                  </button>
                  <button 
                    onClick={() => setSelectedColor('brown')}
                    className={`w-[32px] h-[32px] rounded-full border border-[#000000] p-[3px] flex items-center justify-center ${selectedColor === 'brown' ? 'ring-2 ring-black ring-offset-2' : ''}`}
                  >
                    <div className="w-full h-full rounded-full bg-[#7D3D0E]"></div>
                  </button>
                </div>
              </div>

              {/* Size Selection */}
              <div className="py-[18px] flex flex-col gap-[10px]">
                <div className="flex justify-between items-center">
                  <span className="text-[12px] font-semibold text-[#000000]">Size</span>
                  <button className="text-[12px] font-normal underline text-[#262626]">Size Guide</button>
                </div>
                <div className="flex flex-wrap gap-[12px]">
                  {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((size) => (
                    <button
                      key={size}
                      onClick={() => setSelectedSize(size)}
                      className={`w-[45px] h-[45px] flex items-center justify-center text-[12px] font-normal transition-colors border ${
                        selectedSize === size ? 'bg-[#262626] text-white border-[#262626]' : 'bg-[#F5F4F4] text-[#262626] border-transparent hover:bg-[#DDDBDC]'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Button */}
              <div className="py-[32px] flex flex-col gap-[10px]">
                <Button className="w-full py-[12px] bg-[#262626] text-white hover:bg-black uppercase tracking-widest text-[14px] rounded-none h-auto">
                  ADD TO BAG
                </Button>
              </div>

              {/* Info Items */}
              <div className="flex flex-col gap-[24px] py-[24px] border-t border-[#DDDBDC]">
                <div className="flex gap-[16px] items-start">
                  <Download className="w-[34px] h-[34px] p-[8px] border border-[#DDDBDC] text-[#262626]" />
                  <div className="flex flex-col">
                    <span className="text-[14px] font-semibold text-[#000000]">Free Shipping</span>
                    <span className="text-[12px] font-normal text-[#000000]">On all U.S. orders over $100 <Link to="#" className="underline">Learn more.</Link></span>
                  </div>
                </div>
                <div className="flex gap-[16px] items-start">
                  <Download className="w-[34px] h-[34px] p-[8px] border border-[#DDDBDC] text-[#262626]" />
                  <div className="flex flex-col">
                    <span className="text-[14px] font-semibold text-[#000000]">Easy Returns</span>
                    <span className="text-[12px] font-normal text-[#000000]">Extended returns through January 31. <Link to="#" className="underline">Returns Details.</Link></span>
                  </div>
                </div>
                <div className="flex gap-[16px] items-start">
                  <Download className="w-[34px] h-[34px] p-[8px] border border-[#DDDBDC] text-[#262626]" />
                  <div className="flex flex-col">
                    <span className="text-[14px] font-semibold text-[#000000]">Send It As A Gift</span>
                    <span className="text-[12px] font-normal text-[#000000]">Add a free personalized note during checkout.</span>
                  </div>
                </div>
              </div>

              {/* Description & Details */}
              <div className="flex flex-col gap-[16px] pt-[40px] pb-[12px] border-t border-[#DDDBDC]">
                <p className="text-[16px] font-semibold text-[#000000]">Part shirt, part jacket, all style.</p>
                <p className="text-[14px] font-normal leading-[1.5] text-[#000000]">
                  Meet your new chilly weather staple. The ReWool® Oversized Shirt Jacket has all the classic shirt detailing—collar, cuffs with buttons, and a shirttail hem, along with two front chest flap pockets and on-seam pockets. The sleeves are fully lined for added warmth and it’s made with a GRS-certified recycled Italian Wool and GRS-certified recycled nylon blend. Think cozy, comfy, and oh-so easy to layer. With the goal of increasing the use of recycled materials and reducing the harmful impacts of production, the Global Recycled Standard (GRS) sets requirements for third-party certification of recycled input in products—including chain of custody, social and environmental practices, and chemical restrictions.
                </p>
              </div>

              <div className="flex items-center py-[20px] border-b border-[#DDDBDC]">
                <span className="w-[106px] text-[16px] font-semibold text-[#000000]">Model</span>
                <span className="text-[14px] font-normal text-[#000000]">Model is 6′2″, wearing a size M</span>
              </div>

              <div className="flex items-start py-[20px] border-b border-[#DDDBDC]">
                <span className="w-[106px] text-[16px] font-semibold text-[#000000]">Fit</span>
                <div className="flex flex-col text-[14px] font-normal text-[#000000]">
                  <span>Questions about fit?</span>
                  <Link to="#" className="underline">Contact Us</Link>
                  <Link to="#" className="underline">Size Guide</Link>
                </div>
              </div>

              <div className="flex flex-col py-[20px] border-b border-[#DDDBDC] gap-[10px]">
                <span className="text-[16px] font-semibold text-[#000000]">Sustainability</span>
                <div className="w-full h-[63px] bg-[#F5F4F4] flex items-center justify-center overflow-hidden">
                  <img src="https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=400&auto=format" alt="Sustainability" className="w-full object-cover" />
                </div>
              </div>
            </div>
          </div>
        </SectionWrapper>

        {/* Section 02: Recommended Products */}
        <SectionWrapper className="px-4 md:px-[80px] lg:px-[196px] py-[64px] flex flex-col gap-[8px]">
          <h2 className="text-[16px] font-semibold text-[#262626] mb-[24px]">Recommended Products</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[24px]">
            {recommendedProducts.map((p, i) => (
              <ProductCard key={i} {...p} />
            ))}
          </div>
        </SectionWrapper>

        {/* Section 03: Reviews */}
        <SectionWrapper className="px-4 md:px-[80px] lg:px-[196px] py-[40px] flex flex-col gap-[40px]">
          <h2 className="text-[24px] font-semibold text-center text-[#262626]">Reviews</h2>
          
          {/* Overall Rating Box */}
          <div className="bg-[#F5F4F4] px-4 md:px-[56px] py-[36px] flex flex-col md:flex-row gap-[55px] items-stretch">
            <div className="flex-1 flex flex-col gap-[15px]">
              <span className="text-[16px] font-semibold text-[#262626]">5.0 Overall Rating</span>
              <div className="flex items-center gap-[4px]">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-[22px] h-[22px] fill-[#262626]" />
                ))}
              </div>
            </div>
            
            <div className="flex-1 flex flex-col gap-[8px]">
              {[5, 4, 3, 2, 1].map((rating) => (
                <div key={rating} className="flex items-center gap-[4px]">
                  <span className="w-[10px] text-[12px] text-[#737373]">{rating}</span>
                  <Star className="w-[12px] h-[12px] fill-[#262626]" />
                  <div className="flex-1 h-[6px] bg-[#DDDBDC] relative">
                    {rating === 5 && <div className="absolute inset-0 w-full bg-[#262626]"></div>}
                  </div>
                  <span className="w-[10px] text-[12px] text-[#737373]">{rating === 5 ? '2' : '0'}</span>
                </div>
              ))}
            </div>

            <div className="flex-1 flex flex-col gap-[4px]">
              <span className="text-[16px] font-semibold text-[#262626]">Runs slightly large</span>
              <div className="flex gap-[4px] py-[16px]">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className={`flex-1 h-[8px] ${i === 3 ? 'bg-[#262626]' : 'bg-[#DDDBDC]'}`}></div>
                ))}
              </div>
              <div className="flex justify-between text-[12px] text-[#262626]">
                <span>Run small</span>
                <span>Run large</span>
              </div>
            </div>
          </div>

          {/* Filter & Sort */}
          <div className="flex flex-col sm:flex-row justify-between items-center gap-[20px] md:gap-[40px]">
            <button className="flex items-center gap-[10px] px-[16px] py-[16px] border border-[#DDDBDC] w-full sm:w-[240px]">
              <span className="text-[24px] font-semibold text-[#000000] flex-1 text-left">Filter</span>
              <Filter className="w-[24px] h-[24px]" />
            </button>
            <button className="flex items-center gap-[10px] px-[16px] py-[16px] border border-[#DDDBDC] w-full sm:w-[240px]">
              <div className="flex flex-col items-start flex-1">
                <span className="text-[24px] font-semibold text-[#000000]">Sort by:</span>
                <span className="text-[12px] text-[#737373]">Highest to Lowest Rating</span>
              </div>
              <ChevronDown className="w-[24px] h-[24px]" />
            </button>
          </div>

          {/* Review List */}
          <div className="flex flex-col gap-[1px] bg-[#DDDBDC]">
            {reviews.map((review, idx) => (
              <div key={idx} className="bg-white flex flex-col md:flex-row gap-[10px] p-6 md:py-[57px]">
                <div className="w-full md:w-[230px] flex flex-col">
                  <span className="text-[16px] font-semibold text-[#000000]">{review.name}</span>
                  <div className="flex items-center gap-[4px] py-[8px]">
                    <CheckCircle className="w-[18px] h-[18px] text-[#262626] fill-[#262626] text-white" />
                    <span className="text-[12px] text-[#262626]">Verified</span>
                  </div>
                  <div className="flex flex-col gap-[4px] mt-[12px]">
                    <div className="flex gap-[4px] text-[12px]">
                      <span className="font-semibold text-[#262626]">Height:</span>
                      <span className="text-[#262626]">{review.stats.height}</span>
                    </div>
                    <div className="flex gap-[4px] text-[12px]">
                      <span className="font-semibold text-[#262626]">Weight (lbs):</span>
                      <span className="text-[#262626]">{review.stats.weight}</span>
                    </div>
                    <div className="flex gap-[4px] text-[12px]">
                      <span className="font-semibold text-[#262626]">Body Type:</span>
                      <span className="text-[#262626]">{review.stats.bodyType}</span>
                    </div>
                    <div className="flex gap-[4px] text-[12px] mt-[8px]">
                      <span className="font-semibold text-[#262626]">Size Purchased:</span>
                      <span className="text-[#262626]">{review.stats.sizePurchased}</span>
                    </div>
                    <div className="flex gap-[4px] text-[12px]">
                      <span className="font-semibold text-[#262626]">Usual Size:</span>
                      <span className="text-[#262626]">{review.stats.usualSize}</span>
                    </div>
                  </div>
                </div>

                <div className="flex-1 flex flex-col gap-[12px]">
                  <div className="flex items-center gap-[4px]">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-[20px] h-[20px] fill-[#262626]" />
                    ))}
                  </div>
                  <h3 className="text-[16px] font-semibold text-[#000000]">{review.title}</h3>
                  <p className="text-[14px] leading-[1.5] text-[#000000]">{review.content}</p>
                </div>

                <div className="text-[12px] text-[#737373] mt-[20px] md:mt-0">
                  {review.date}
                </div>
              </div>
            ))}
          </div>
        </SectionWrapper>

        {/* Section 04: Transparent Pricing */}
        <SectionWrapper className="px-4 md:px-[80px] py-[80px] flex flex-col items-center gap-[16px]">
          <div className="w-full max-w-[684px] flex flex-col items-center gap-[16px] text-center">
            <h2 className="text-[24px] font-semibold text-[#262626]">Transparent Pricing</h2>
            <p className="text-[14px] leading-[1.5] text-[#262626]">
              We publish what it costs us to make every one of our products. There are a lot of costs we can't neatly account for - like design, fittings, wear testing, rent on office and retail space - but we believe you deserve to know what goes into making the products you love.
            </p>
          </div>

          <div className="w-full max-w-[684px] grid grid-cols-2 md:grid-cols-5 items-stretch mt-8">
            {[
              { label: "Materials", value: "$47.96", icon: <Info className="w-[30px] h-[30px]" /> },
              { label: "Hardware", value: "$5.74", icon: <Info className="w-[30px] h-[30px]" /> },
              { label: "Labor", value: "$13.75", icon: <Info className="w-[30px] h-[30px]" /> },
              { label: "Duties", value: "$8.09", icon: <Info className="w-[30px] h-[30px]" /> },
              { label: "Transport", value: "$1.53", icon: <Info className="w-[30px] h-[30px]" /> }
            ].map((item, i) => (
              <div key={i} className="flex flex-col items-center gap-[12px] p-[24px]">
                <div className="w-[58px] h-[58px] flex items-center justify-center border border-[#737373] text-[#737373]">
                  {item.icon}
                </div>
                <div className="text-center">
                  <p className="text-[12px] text-[#262626] font-normal leading-tight">{item.label}</p>
                  <p className="text-[12px] text-[#262626] font-normal leading-tight">{item.value}</p>
                </div>
              </div>
            ))}
          </div>
        </SectionWrapper>
      </main>

      <Footer />
    </div>
  );
};

export default ProductDetail;
