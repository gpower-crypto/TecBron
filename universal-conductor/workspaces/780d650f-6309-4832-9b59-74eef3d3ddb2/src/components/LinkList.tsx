import React from 'react';

interface LinkListProps {
  title: string;
  links: { text: string; href: string }[];
}

const LinkList: React.FC<LinkListProps> = ({ title, links }) => {
  return (
    <div className="flex flex-col gap-4 w-full">
      <h3 className="text-[#737373] text-[10px] font-semibold leading-[1.6em] tracking-[0.6px] text-left">
        {title}
      </h3>
      <ul className="flex flex-col gap-4">
        {links.map((link, index) => (
          <li key={index}>
            <a href={link.href} className="text-[#262626] text-[14px] font-normal leading-[1.2em] tracking-[1px] text-left">
              {link.text}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default LinkList;
