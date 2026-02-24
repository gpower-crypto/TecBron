import React from 'react';
import IconItem from './IconItem';

interface FeaturedShopCardProps {
  title: string;
  image: string;
  className?: string;
}

/**
 * FeaturedShopCard component based on Figma ID 6:319.
 * Editorial-style card used within the navigation mega-menu.
 */
const FeaturedShopCard: React.FC<FeaturedShopCardProps> = ({
  title,
  image,
  className = '',
}) => {
  return (
    <div
      className={`relative flex flex-row items-end overflow-hidden group cursor-pointer ${className}`}
      style={{
        // layout_H8IEZI
        height: '262px',
        padding: '12px 16px',
        gap: '12px',
        flex: '1 1 0%',
      }}
    >
      {/* Background Image */}
      <div 
        className="absolute inset-0 z-0 transition-transform duration-700 group-hover:scale-110"
        style={{
          backgroundImage: `url(${image})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
      />
      
      {/* Overlay for text readability */}
      <div className="absolute inset-0 z-10 bg-black/10 group-hover:bg-black/20 transition-colors" />

      {/* Title (6:313) */}
      <h3
        className="relative z-20 whitespace-pre-line"
        style={{
          // Display/100 - demi
          fontFamily: '"Maison Neue", sans-serif',
          fontWeight: 600,
          fontSize: '24px',
          lineHeight: '1.385em',
          color: '#FFFFFF',
        }}
      >
        {title}
      </h3>

      {/* Arrow Icon (6:315) */}
      <div className="relative z-20 mb-1 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
        <IconItem name="ArrowRight" color="#FFFFFF" size={24} />
      </div>
    </div>
  );
};

export default FeaturedShopCard;
