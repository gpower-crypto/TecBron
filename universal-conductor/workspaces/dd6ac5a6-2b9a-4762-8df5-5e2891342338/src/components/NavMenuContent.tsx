import React from 'react';
import NavMenuLinks from './NavMenuLinks';
import FeaturedShopCard from './FeaturedShopCard';

/**
 * NavMenuContent component based on Figma ID 6:326.
 * The inner content of the navigation dropdown mega-menu.
 */
const NavMenuContent: React.FC = () => {
  return (
    <div 
      className="flex flex-row bg-white w-full border-t border-[#DDDBDC] shadow-sm"
      style={{
        // layout_5X9SXT
        padding: '54px 140px 90px',
        gap: '24px',
        justifyContent: 'stretch',
        alignItems: 'stretch',
      }}
    >
      {/* HIGHLIGHTS Column (6:308) */}
      <NavMenuLinks 
        title="HIGHLIGHTS"
        links={[
          "Shop All New Arrivals",
          "The Gift Guide",
          "New Bottoms",
          "New Tops",
          "T-Shirt Bundles",
          "Under $100"
        ]}
      />

      {/* FEATURED SHOPS Column (6:309) */}
      <NavMenuLinks 
        title="FEATURED SHOPS"
        links={[
          "The Holiday Outfit Edit",
          "Giftable Sweaters",
          "Uniform & Capsule",
          "The Performance Chino Shop",
          "Top Rated Men’s Clothing"
        ]}
      />

      {/* Featured Card 1 (6:319) */}
      <FeaturedShopCard 
        title={"The Holiday\nOutfit Edit"}
        image="https://images.unsplash.com/photo-1549062572-544a64fb0c56?q=80&w=1974&auto=format&fit=crop"
      />

      {/* Featured Card 2 (6:320) */}
      <FeaturedShopCard 
        title={"Giftable \nSweaters"}
        image="https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?q=80&w=1972&auto=format&fit=crop"
      />
    </div>
  );
};

export default NavMenuContent;
