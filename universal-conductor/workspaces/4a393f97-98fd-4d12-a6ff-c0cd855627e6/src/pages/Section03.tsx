import React from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SectionWrapper from '../components/SectionWrapper';
import ReviewSummary from '../components/ReviewSummary';
import ReviewFilters from '../components/ReviewFilters';
import ReviewItem from '../components/ReviewItem';

const Section03: React.FC = () => {
  const reviews = [
    {
      author: 'ElizabethRBklyn',
      verified: true,
      height: '5’9” - 5’11”',
      weight: '161 - 180 lb',
      bodyType: 'Petite',
      sizePurchased: 'L',
      usualSize: 'L',
      rating: 5,
      title: 'Warm and very attractive on',
      content: 'Got this to keep my husband warm on those chilly late fall days. He loves it as it not only is pretty warm but he looks good in it and he knows it.',
      date: '14 days ago',
    },
    {
      author: 'Anonymous',
      verified: true,
      height: '5’9” - 5’11”',
      weight: '161 - 180 lb',
      bodyType: 'Petite',
      sizePurchased: 'L',
      usualSize: 'L',
      rating: 5,
      title: 'Super comfy',
      content: 'Great quality, warm and super comfy. Got the XL cuz I have a large back and it fits perfect. It does run a bit oversized which is good.',
      date: '14 days ago',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      
      <main className="flex-grow">
        <SectionWrapper className="px-[20px] md:px-[196px] py-[80px]">
          <h2 className="text-[24px] font-semibold text-[#262626] mb-[40px] leading-[1.385]">
            Reviews
          </h2>

          <ReviewSummary />

          <ReviewFilters />

          <div className="flex flex-col">
            {reviews.map((review, index) => (
              <ReviewItem
                key={index}
                {...review}
                isLast={index === reviews.length - 1}
              />
            ))}
          </div>
        </SectionWrapper>
      </main>

      <Footer />
    </div>
  );
};

export default Section03;
