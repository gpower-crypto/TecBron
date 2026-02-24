import FooterColumn from "./FooterColumn";
import NewsletterForm from "./NewsletterForm";
import LegalLinks from "./LegalLinks";

const Footer = () => {
  const accountLinks = [
    { label: "Log In", href: "#" },
    { label: "Sign Up", href: "#" },
    { label: "Redeem a Gift Card", href: "#" },
  ];

  const companyLinks = [
    { label: "About", href: "#" },
    { label: "Environmental Initiatives", href: "#" },
    { label: "Factories", href: "#" },
    { label: "DEI", href: "#" },
    { label: "Careers", href: "#" },
    { label: "International", href: "#" },
    { label: "Accessibility", href: "#" },
  ];

  const helpLinks = [
    { label: "Help Center", href: "#" },
    { label: "Return Policy", href: "#" },
    { label: "Shipping Info", href: "#" },
    { label: "Bulk Orders", href: "#" },
  ];

  const connectLinks = [
    { label: "Facebook", href: "#" },
    { label: "Instagram", href: "#" },
    { label: "Twitter", href: "#" },
    { label: "Affiliates", href: "#" },
    { label: "Out Stores", href: "#" },
  ];

  return (
    <footer className="flex flex-col items-center pt-[40px] px-[72px] pb-0 w-full max-w-[1400px] mx-auto bg-[#F5F4F4]">
      {/* Top section: Columns and Newsletter */}
      <div className="flex flex-row self-stretch items-start justify-between flex-wrap lg:flex-nowrap">
        <div className="flex flex-row flex-1 flex-wrap md:flex-nowrap">
          <FooterColumn title="Acount" links={accountLinks} />
          <FooterColumn title="Company" links={companyLinks} />
          <FooterColumn title="Get Help" links={helpLinks} />
          <FooterColumn title="Connect" links={connectLinks} />
        </div>
        <NewsletterForm />
      </div>

      {/* Bottom section: Legal links and copyright */}
      <div className="flex flex-col items-center self-stretch gap-[16px] py-[16px] px-0 mt-[40px] border-t border-[#DDDBDC]">
        <LegalLinks />
        <p className="font-['Maison_Neue'] font-normal text-[12px] leading-[1.33em] tracking-[0.0167em] text-[#737373] text-center w-full">
          © 2023 All Rights Reserved
        </p>
      </div>
    </footer>
  );
};

export default Footer;
