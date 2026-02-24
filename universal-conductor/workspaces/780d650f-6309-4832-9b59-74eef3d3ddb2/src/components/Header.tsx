import PromoBar from "./PromoBar";
import MainNav from "./MainNav";
import SubNav from "./SubNav";

const Header = () => {
  return (
    <header className="w-full flex flex-col items-center bg-white sticky top-0 z-50">
      <PromoBar />
      <MainNav />
      <SubNav />
    </header>
  );
};

export default Header;
