import React from 'react';
import FooterColumn from './FooterColumn';
import NewsletterForm from './NewsletterForm';
import LegalLinks from './LegalLinks';

const Footer = () => {
  return (
    <footer className="flex flex-col items-center bg-[#F5F4F4] w-full max-w-[1400px] mx-auto px-[72px] pt-[40px] pb-0">
      {/* Top Section: Links and Newsletter */}
      <div className="flex flex-row items-start self-stretch w-full">
        <FooterColumn 
          title="Account" 
          links={["Log In", "Sign Up", "Redeem a Gift Card"]} 
        />
        <FooterColumn 
          title="Company" 
          links={["About", "Environmental Initiatives", "Factories", "DEI", "Careers", "International", "Accessibility"]} 
        />
        <FooterColumn 
          title="Get Help" 
          links={["Help Center", "Return Policy", "Shipping Info", "Bulk Orders"]} 
        />
        <FooterColumn 
          title="Connect" 
          links={["Facebook", "Instagram", "Twitter", "Affiliates", "Out Stores"]} 
        />
        <div className="flex flex-row items-start justify-center flex-1 min-w-fit">
          <NewsletterForm />
        </div>
      </div>

      {/* Bottom Section: Legal and Copyright */}
      <div className="flex flex-col items-center self-stretch gap-[16px] py-[16px] px-0">
        <LegalLinks />
        <p className="text-[#737373] font-['Maison_Neue'] text-[12px] leading-[1.333em] tracking-[0.0166em] text-center w-full">
          © 2023 All Rights Reserved
        </p>
      </div>
    </footer>
  );
};

export default Footer;
