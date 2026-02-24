import { Search, User, ShoppingCart } from "lucide-react";
import Logo from "./Logo";
import NavItem from "./NavItem";

const MainNav = () => {
  return (
    <div className="w-full h-[64px] border-b border-[#DDDBDC] flex items-center justify-between px-[68px] relative bg-white">
      <div className="flex items-center">
        <NavItem to="/women" active={false}>Women</NavItem>
        <NavItem to="/men" active={true}>Men</NavItem>
        <NavItem to="/about" active={false}>About</NavItem>
        <NavItem to="/stories" active={false}>Everworld Stories</NavItem>
      </div>

      <div className="absolute left-1/2 -translate-x-1/2">
        <Logo />
      </div>

      <div className="flex items-center">
        <button className="p-3 hover:bg-black/5 rounded-full transition-colors">
          <Search className="w-4 h-4 text-[#262626]" strokeWidth={2} />
        </button>
        <button className="p-3 hover:bg-black/5 rounded-full transition-colors">
          <User className="w-4 h-4 text-[#262626]" strokeWidth={2} />
        </button>
        <button className="p-3 hover:bg-black/5 rounded-full transition-colors">
          <ShoppingCart className="w-4 h-4 text-[#262626]" strokeWidth={2} />
        </button>
      </div>
    </div>
  );
};

export default MainNav;
