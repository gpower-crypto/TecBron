import React from "react";
import HeaderTopBar from "../components/HeaderTopBar";
import HeaderNav from "../components/HeaderNav";
import HeaderTabs from "../components/HeaderTabs";

const HeaderPage: React.FC = () => {
  return (
    <div>
      <HeaderTopBar />
      <HeaderNav />
      <HeaderTabs activeTab="/men" /> {/* Example: setting 'Men' as active tab */}
    </div>
  );
};

export default HeaderPage;
