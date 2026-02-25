import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const Footer = () => {
  const sections = [
    {
      title: 'Acount',
      links: [
        { label: 'Log In', href: '#' },
        { label: 'Sign Up', href: '#' },
        { label: 'Redeem a Gift Card', href: '#' },
      ],
    },
    {
      title: 'Company',
      links: [
        { label: 'About', href: '#' },
        { label: 'Environmental Initiatives', href: '#' },
        { label: 'Factories', href: '#' },
        { label: 'DEI', href: '#' },
        { label: 'Careers', href: '#' },
        { label: 'International', href: '#' },
        { label: 'Accessibility', href: '#' },
      ],
    },
    {
      title: 'Get Help',
      links: [
        { label: 'Help Center', href: '#' },
        { label: 'Return Policy', href: '#' },
        { label: 'Shipping Info', href: '#' },
        { label: 'Bulk Orders', href: '#' },
      ],
    },
    {
      title: 'Connect',
      links: [
        { label: 'Facebook', href: '#' },
        { label: 'Instagram', href: '#' },
        { label: 'Twitter', href: '#' },
        { label: 'Affiliates', href: '#' },
        { label: 'Out Stores', href: '#' },
      ],
    },
  ];

  const bottomLinks = [
    'Privacy Policy',
    'Terms of Service',
    'Do Not Sell or Share My Personal Information',
    'CS Supply Chain Transparency',
    'Vendor Code of Conduct',
    'Sitemap Pages',
    'Sitemap Products',
  ];

  return (
    <footer className="w-full bg-[#F5F4F4] pt-[40px] px-[20px] md:px-[72px] flex flex-col items-center">
      <div className="w-full flex flex-col lg:flex-row justify-between items-start gap-10 lg:gap-0">
        <div className="flex flex-wrap md:flex-nowrap w-full lg:w-auto">
          {sections.map((section, idx) => (
            <div key={idx} className="flex flex-col gap-[20px] p-[20px] min-w-[160px] flex-1 md:flex-none">
              <h3 className="text-[#262626] font-semibold text-[16px] leading-[1.5em] tracking-[0.0125em]">
                {section.title}
              </h3>
              <div className="flex flex-col gap-[10px]">
                {section.links.map((link, lIdx) => (
                  <Link
                    key={lIdx}
                    to={link.href}
                    className="text-[#737373] text-[14px] leading-[1.2em] tracking-[0.1em] hover:text-[#262626] transition-colors"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Newsletter Section */}
        <div className="p-[20px] flex items-center">
          <div className="flex">
            <div className="w-[300px] md:w-[388px] h-[54px] bg-white border border-[#DDDBDC] px-[15px] flex items-center">
              <input
                type="email"
                placeholder="Email Address"
                className="w-full bg-transparent border-none outline-none text-[#737373] text-[14px] leading-[1.2em] tracking-[0.1em] placeholder:text-[#737373]"
              />
            </div>
            <button className="h-[54px] w-[52px] bg-[#262626] border border-[#262626] flex items-center justify-center hover:bg-[#404040] transition-colors group">
              <ArrowRight className="w-6 h-6 text-white group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="w-full mt-[40px] flex flex-col items-center gap-[16px] py-[16px] border-t border-[#DDDBDC]">
        <div className="flex flex-wrap justify-center gap-x-[24px] gap-y-[12px]">
          {bottomLinks.map((link, idx) => (
            <Link
              key={idx}
              to="#"
              className="text-[#737373] text-[12px] leading-[1.33em] tracking-[0.0167em] hover:text-[#262626] transition-colors text-center"
            >
              {link}
            </Link>
          ))}
        </div>
        <div className="text-[#737373] text-[12px] leading-[1.33em] tracking-[0.0167em] text-center">
          © 2023 All Rights Reserved
        </div>
      </div>
    </footer>
  );
};

export default Footer;
