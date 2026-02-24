import { Link } from "react-router-dom";

interface FooterColumnProps {
  title: string;
  links: {
    label: string;
    href: string;
  }[];
}

const FooterColumn = ({ title, links }: FooterColumnProps) => {
  return (
    <div className="flex flex-col gap-[20px] p-[20px] flex-1 min-w-[150px]">
      <h3 className="font-['Maison_Neue'] font-semibold text-[16px] leading-[1.5em] tracking-[0.0125em] text-[#262626]">
        {title}
      </h3>
      <div className="flex flex-col self-stretch gap-[10px]">
        {links.map((link, index) => (
          <Link
            key={index}
            to={link.href}
            className="font-['Maison_Neue'] font-normal text-[14px] leading-[1.2em] tracking-[0.1em] text-[#737373] hover:text-[#262626] transition-colors"
          >
            {link.label}
          </Link>
        ))}
      </div>
    </div>
  );
};

export default FooterColumn;
