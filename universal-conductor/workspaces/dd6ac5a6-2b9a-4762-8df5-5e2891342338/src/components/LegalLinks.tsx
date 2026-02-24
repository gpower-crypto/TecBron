import { Link } from 'react-router-dom';

const LegalLinks = () => {
  const links = [
    { label: "Privacy Policy", to: "#" },
    { label: "Terms of Service", to: "#" },
    { label: "Do Not Sell or Share My Personal Information", to: "#" },
    { label: "CS Supply Chain Transparency", to: "#" },
    { label: "Vendor Code of Conduct", to: "#" },
    { label: "Sitemap Pages", to: "#" },
    { label: "Sitemap Products", to: "#" },
  ];

  return (
    <div 
      className="flex flex-row justify-center items-start gap-[24px] self-stretch w-full py-[16px]"
      style={{
        // layout_IDH09O: mode: row, gap: 24px, justifyContent: center
      }}
    >
      {links.map((link) => (
        <Link
          key={link.label}
          to={link.to}
          className="text-[#737373] font-['Maison_Neue'] text-[12px] font-normal leading-[1.333em] tracking-[0.0166em] text-center hover:text-[#262626] transition-colors"
          style={{
            // Text/200: 12px, 1.333em LH, 1.666% LS
          }}
        >
          {link.label}
        </Link>
      ))}
    </div>
  );
};

export default LegalLinks;
