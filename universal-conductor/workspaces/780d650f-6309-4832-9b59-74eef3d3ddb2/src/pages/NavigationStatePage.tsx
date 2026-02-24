import Header from "../components/Header";
import NavDropdown from "../components/NavDropdown";
import HeroSection from "../components/HeroSection";
import CategoryGrid from "../components/CategoryGrid";

const NavigationStatePage = () => {
  return (
    <div className="w-[1400px] h-[1010px] bg-white relative overflow-hidden">
      <HeroSection />
      <CategoryGrid />
      <div className="absolute top-[196px] left-0 w-[1400px] h-[814px] bg-black bg-opacity-60 z-10" />
      <NavDropdown />
    </div>
  );
};

export default NavigationStatePage;
