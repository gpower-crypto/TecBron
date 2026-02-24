import React from 'react';

interface FooterColumnProps {
  title: string;
  links: string[];
}

const FooterColumn = ({ title, links }: FooterColumnProps) => {
  return (
    <div className="flex flex-col gap-[20px] p-[20px] flex-1">
      <h3 className="text-[#262626] font-['Maison_Neue'] font-semibold text-[16px] leading-[1.5em] tracking-[0.0125em] uppercase">
        {title}
      </h3>
      <div className="flex flex-col items-start gap-[10px] self-stretch">
        {links.map((link, index) => (
          <a
            key={index}
            href="#"
            className="text-[#737373] font-['Maison_Neue'] text-[14px] leading-[1.2em] tracking-[0.1em] hover:text-[#262626] transition-colors"
          >
            {link}
          </a>
        ))}
      </div>
    </div>
  );
};

export default FooterColumn;
