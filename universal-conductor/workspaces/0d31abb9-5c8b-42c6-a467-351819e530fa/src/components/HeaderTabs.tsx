import React from "react";
import { Link } from "react-router-dom";

interface HeaderTabsProps {
  activeTab?: string;
}

const HeaderTabs: React.FC<HeaderTabsProps> = ({ activeTab }) => {
  const tabs = [
    { name: "Holiday Gifting", link: "/holiday-gifting" },
    { name: "New Arrivals", link: "/new-arrivals" },
    { name: "Best-Sellers", link: "/best-sellers" },
    { name: "Clothing", link: "/clothing" },
    { name: "Tops & Sweaters", link: "/tops-sweaters" },
    { name: "Pants & Jeans", link: "/pants-jeans" },
    { name: "Outerwear", link: "/outerwear" },
    { name: "Shoes & Bags", link: "/shoes-bags" },
    { name: "Sale", link: "/sale", color: "#D0021B" },
  ];

  return (
    <nav className="flex justify-center items-center self-stretch px-68 py-5 gap-3">
      {tabs.map((tab) => (
        <Link
          key={tab.link}
          to={tab.link}
          className={{
            [`text-sm py-2 px-3`]: true,
            'text-gray-500 hover:text-gray-800': tab.color !== '#D0021B',
            'text-red-500 hover:text-red-700': tab.color === '#D0021B',
            'font-bold': activeTab === tab.link,
          }}
          style={{ color: tab.color }}
        >
          {tab.name}
        </Link>
      ))}
    </nav>
  );
};

export default HeaderTabs;
