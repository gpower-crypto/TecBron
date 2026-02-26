import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

const Footer = () => {
  const footerLinks = [
    {
      title: 'Account',
      links: [
        { label: 'Log In', to: '/login' },
        { label: 'Sign Up', to: '/signup' },
        { label: 'Redeem a Gift Card', to: '/gift-card' },
      ],
    },
    {
      title: 'Company',
      links: [
        { label: 'About', to: '/about' },
        { label: 'Environmental Initiatives', to: '/initiatives' },
        { label: 'Factories', to: '/factories' },
        { label: 'DEI', to: '/dei' },
        { label: 'Careers', to: '/careers' },
        { label: 'International', to: '/international' },
        { label: 'Accessibility', to: '/accessibility' },
      ],
    },
    {
      title: 'Get Help',
      links: [
        { label: 'Help Center', to: '/help' },
        { label: 'Return Policy', to: '/returns' },
        { label: 'Shipping Info', to: '/shipping' },
        { label: 'Bulk Orders', to: '/bulk' },
      ],
    },
    {
      title: 'Connect',
      links: [
        { label: 'Facebook', to: 'https://facebook.com' },
        { label: 'Instagram', to: 'https://instagram.com' },
        { label: 'Twitter', to: 'https://twitter.com' },
        { label: 'Affiliates', to: '/affiliates' },
        { label: 'Our Stores', to: '/stores' },
      ],
    },
  ];

  return (
    <footer className="w-full bg-[#F5F4F4] pt-[40px] px-[72px] flex flex-col items-center">
      <div className="w-full flex flex-wrap lg:flex-nowrap justify-between gap-[20px]">
        {footerLinks.map((section) => (
          <div key={section.title} className="flex flex-col gap-[20px] p-[20px] min-w-[150px] flex-1">
            <h3 className="text-[16px] font-semibold text-[#262626] uppercase tracking-[0.0125em]">{section.title}</h3>
            <ul className="flex flex-col gap-[10px]">
              {section.links.map((link) => (
                <li key={link.label}>
                  <Link 
                    to={link.to} 
                    className="text-[14px] text-[#737373] hover:text-[#262626] transition-colors tracking-[0.1em]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        {/* Newsletter */}
        <div className="flex flex-col gap-[20px] p-[20px] flex-1 min-w-[300px]">
          <div className="flex items-center">
            <div className="relative flex-1">
              <input 
                type="email" 
                placeholder="Email Address" 
                className="w-full h-[52px] bg-white border border-[#DDDBDC] px-[15px] text-[14px] text-[#737373] focus:outline-none focus:border-[#262626] transition-colors tracking-[0.1em]"
              />
              <button className="absolute right-0 top-0 h-full w-[52px] bg-[#262626] flex items-center justify-center hover:bg-[#000000] transition-colors">
                <ArrowRight className="w-[24px] h-[24px] text-white" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="w-full flex flex-col items-center gap-[16px] py-[16px] border-t border-[#DDDBDC] mt-[40px]">
        <div className="flex flex-wrap justify-center gap-[24px]">
          <Link to="/privacy" className="text-[12px] text-[#737373] hover:text-[#262626] transition-colors">Privacy Policy</Link>
          <Link to="/terms" className="text-[12px] text-[#737373] hover:text-[#262626] transition-colors">Terms of Service</Link>
          <Link to="/do-not-sell" className="text-[12px] text-[#737373] hover:text-[#262626] transition-colors text-center">Do Not Sell or Share My Personal Information</Link>
          <Link to="/transparency" className="text-[12px] text-[#737373] hover:text-[#262626] transition-colors">CS Supply Chain Transparency</Link>
          <Link to="/conduct" className="text-[12px] text-[#737373] hover:text-[#262626] transition-colors">Vendor Code of Conduct</Link>
          <Link to="/sitemap-pages" className="text-[12px] text-[#737373] hover:text-[#262626] transition-colors">Sitemap Pages</Link>
          <Link to="/sitemap-products" className="text-[12px] text-[#737373] hover:text-[#262626] transition-colors">Sitemap Products</Link>
        </div>
        <p className="text-[12px] text-[#737373]">© 2023 All Rights Reserved</p>
      </div>
    </footer>
  );
};

export default Footer;
