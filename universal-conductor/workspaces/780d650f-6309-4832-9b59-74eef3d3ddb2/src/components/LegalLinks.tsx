import { Link } from "react-router-dom";

const LegalLinks = () => {
  const links = [
    { label: "Privacy Policy", href: "#" },
    { label: "Terms of Service", href: "#" },
    { label: "Do Not Sell or Share My Personal Information", href: "#" },
    { label: "CS Supply Chain Transparency", href: "#" },
    { label: "Vendor Code of Conduct", href: "#" },
    { label: "Sitemap Pages", href: "#" },
    { label: "Sitemap Products", href: "#" },
  ];

  return (
    <div className="flex flex-row justify-center self-stretch gap-[24px] flex-wrap">
      {links.map((link, index) => (
        <Link
          key={index}
          to={link.href}
          className="font-['Maison_Neue'] font-normal text-[12px] leading-[1.33em] tracking-[0.0167em] text-[#737373] hover:text-[#262626] transition-colors whitespace-nowrap"
        >
          {link.label}
        </Link>
      ))}
    </div>
  );
};

export default LegalLinks;
