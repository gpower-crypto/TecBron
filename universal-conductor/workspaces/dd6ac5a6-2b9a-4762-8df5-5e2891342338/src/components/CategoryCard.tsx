import React from 'react';

interface CategoryCardProps {
  label: string;
  imageSrc: string;
  className?: string;
}

/**
 * CategoryCard component derived from Figma nodes like 11:3398.
 * Individual category item with an image and an underlined label.
 */
const CategoryCard: React.FC<CategoryCardProps> = ({ label, imageSrc, className = '' }) => {
  return (
    <div
      className={`flex flex-col items-center flex-1 min-w-0 ${className}`}
      style={{
        // layout_F8Z9H6
        gap: '12px',
      }}
    >
      {/* image (e.g., 11:3399) */}
      <div
        className="w-full relative overflow-hidden bg-[#F5F4F4]"
        style={{
          // layout_PBUWWO
          height: '263px',
        }}
      >
        <img
          src={imageSrc}
          alt={label}
          className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
        />
      </div>

      {/* label (e.g., 11:3400) */}
      <span
        style={{
          // Text/300 - underline
          fontFamily: '"Maison Neue", sans-serif',
          fontWeight: 400,
          fontSize: '14px',
          lineHeight: '1.428em',
          letterSpacing: '0.1em',
          textAlign: 'center',
          color: '#262626', // fills 500
          textDecoration: 'underline',
          textUnderlineOffset: '4px',
          textTransform: 'uppercase',
          cursor: 'pointer',
        }}
      >
        {label}
      </span>
    </div>
  );
};

export default CategoryCard;
