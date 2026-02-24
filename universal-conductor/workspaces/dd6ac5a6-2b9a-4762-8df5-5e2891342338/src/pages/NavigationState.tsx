import HeroSection from "@/components/HeroSection";
import CategoryGrid from "@/components/CategoryGrid";
import NavDropdown from "@/components/NavDropdown";

/**
 * NavigationState (ID: 6:368)
 * This page represents the state of the website when the navigation mega-menu is open.
 * It includes the background sections (Hero, Categories), a dark overlay, and the expanded dropdown.
 */
const NavigationState = () => {
  return (
    <div className="relative w-full min-h-screen bg-white">
      {/* Background Content (Sections 01 and 02) */}
      <div className="w-full">
        <HeroSection />
        <CategoryGrid />
      </div>

      {/* Overlay (ID: 6:370) */}
      {/* 
        layout_59J7B4: y: 196, width: 1400, height: 814
        The overlay starts after the Header + SubNav area (approx 196px)
      */}
      <div 
        className="absolute inset-x-0 bottom-0 top-[196px] bg-black/60 z-40"
        aria-hidden="true"
      />

      {/* Dropdown + Header (ID: 6:338) */}
      <div className="absolute top-0 left-0 w-full z-50">
        <NavDropdown />
      </div>
    </div>
  );
};

export default NavigationState;
