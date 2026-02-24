import Header from "./Header";
import NavMenuContent from "./NavMenuContent";

const NavDropdown = () => {
  return (
    <div className="flex flex-col items-center gap-px w-[1400px] h-fit">
      <Header />
      <NavMenuContent />
    </div>
  );
};

export default NavDropdown;
