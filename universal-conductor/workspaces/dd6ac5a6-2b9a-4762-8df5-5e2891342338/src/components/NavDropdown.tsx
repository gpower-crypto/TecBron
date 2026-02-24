import React from 'react';
import Header from './Header';
import NavMenuContent from './NavMenuContent';

/**
 * NavDropdown component based on Figma ID 6:338.
 * Represents the expanded state of the navigation menu, 
 * including the site header and the mega-menu content.
 */
const NavDropdown: React.FC = () => {
  return (
    <div 
      className="flex flex-col items-center bg-white w-full z-50 shadow-2xl"
      style={{
        // layout_HZJT1R
        gap: '1px',
        width: '1400px',
        margin: '0 auto',
      }}
    >
      {/* Header component (4:69) */}
      <Header />
      
      {/* Mega Menu Content (6:326) */}
      <NavMenuContent />
    </div>
  );
};

export default NavDropdown;
