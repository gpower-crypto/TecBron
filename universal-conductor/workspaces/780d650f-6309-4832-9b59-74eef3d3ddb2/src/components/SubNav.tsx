import NavItem from "./NavItem";

const SubNav = () => {
  const links = [
    { label: "Holiday Gifting", to: "/holiday", active: false },
    { label: "New Arrivals", to: "/new", active: false },
    { label: "Best-Sellers", to: "/best", active: false },
    { label: "Clothing", to: "/clothing", active: false },
    { label: "Tops & Sweaters", to: "/tops", active: false },
    { label: "Pants & Jeans", to: "/pants", active: false },
    { label: "Outerwear", to: "/outerwear", active: false },
    { label: "Shoes & Bags", to: "/shoes", active: false },
    { label: "Sale", to: "/sale", active: false, color: "text-[#D0021B]" },
  ];

  return (
    <div className="w-full flex items-center justify-center bg-white">
      {links.map((link) => (
        <NavItem 
          key={link.label} 
          to={link.to} 
          active={link.active}
          className={link.color}
        >
          {link.label}
        </NavItem>
      ))}
    </div>
  );
};

export default SubNav;
