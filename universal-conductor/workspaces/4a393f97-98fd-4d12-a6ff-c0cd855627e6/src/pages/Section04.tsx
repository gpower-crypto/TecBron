import React from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SectionWrapper from '../components/SectionWrapper';
import { Package, Cpu, Scissors, FileText, Truck } from 'lucide-react';

const Section04: React.FC = () => {
  const pricingItems = [
    {
      icon: <Package className="w-8 h-8 text-[#737373]" />,
      label: 'Materials',
      price: '$47.96',
    },
    {
      icon: <Cpu className="w-8 h-8 text-[#737373]" />,
      label: 'Hardware',
      price: '$5.74',
    },
    {
      icon: <Scissors className="w-8 h-8 text-[#737373]" />,
      label: 'Labor',
      price: '$13.75',
    },
    {
      icon: <FileText className="w-8 h-8 text-[#737373]" />,
      label: 'Duties',
      price: '$8.09',
    },
    {
      icon: <Truck className="w-8 h-8 text-[#737373]" />,
      label: 'Transport',
      price: '$1.53',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      
      <main className="flex-grow">
        <SectionWrapper className="py-[80px] px-4">
          <div className="flex flex-col items-center max-w-[684px] mx-auto gap-[16px]">
            {/* Header section */}
            <div className="flex flex-col items-center gap-[16px] text-center w-full">
              <h2 className="text-[24px] font-semibold leading-[1.385] text-[#262626]">
                Transparent Pricing
              </h2>
              <p className="text-[14px] font-normal leading-[1.2] tracking-[0.1em] text-[#262626]">
                We publish what it costs us to make every one of our products. There are a lot of costs we can't neatly account for - like design, fittings, wear testing, rent on office and retail space - but we believe you deserve to know what goes into making the products you love.
              </p>
            </div>

            {/* Pricing items grid */}
            <div className="flex flex-wrap md:flex-nowrap justify-between w-full">
              {pricingItems.map((item, index) => (
                <div 
                  key={index} 
                  className="flex flex-col items-center gap-[12px] p-[24px] flex-1 min-w-[120px]"
                >
                  <div className="w-[74px] h-[60px] flex items-center justify-center bg-white">
                    {item.icon}
                  </div>
                  <div className="text-[12px] font-normal leading-[1.333] tracking-[0.0166em] text-[#262626] text-center whitespace-pre-line">
                    {item.label}
                    <br />
                    {item.price}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </SectionWrapper>
      </main>

      <Footer />
    </div>
  );
};

export default Section04;
