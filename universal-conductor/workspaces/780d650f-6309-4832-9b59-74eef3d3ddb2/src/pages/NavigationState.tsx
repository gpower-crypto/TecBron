import HeroSection from "../components/HeroSection";
import CategoryGrid from "../components/CategoryGrid";
import NavDropdown from "../components/NavDropdown";

const NavigationState = () => {
  return (
    <div className="relative w-full min-h-screen bg-white overflow-x-hidden">
      {/* Main Content (Background) */}
      <div className="flex flex-col w-full">
        <HeroSection />
        <CategoryGrid />
      </div>

      {/* Dark Overlay */}
      {/* Figma says: location (0, 196), dimensions (1400, 814) */}
      {/* 196px is roughly where the Header ends and NavMenuContent begins or where the dropdown starts covering content */}
      <div 
        className="absolute inset-x-0 top-[196px] bottom-0 bg-black/60 z-40 pointer-events-none" 
        style={{ height: '814px' }}
      />

      {/* Navigation Dropdown (Header + Menu) */}
      {/* Figma says: location (0, 0) */}
      <div className="absolute top-0 inset-x-0 z-50">
        <NavDropdown />
      </div>
    </div>
  );
};

export default NavigationState;
