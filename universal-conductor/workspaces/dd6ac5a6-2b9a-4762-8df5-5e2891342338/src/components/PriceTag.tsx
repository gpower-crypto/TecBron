import React from 'react';

interface PriceTagProps {
  label: string;
  className?: string;
}

/**
 * PriceTag component based on Figma ID 10:1547.
 * Used for showing discount percentages or special price tags.
 */
const PriceTag: React.FC<PriceTagProps> = ({ label, className = '' }) => {
  return (
    <div
      className={`inline-flex items-center justify-center bg-white ${className}`}
      style={{
        padding: '4px 6px', // layout_F00F3E
        gap: '10px',        // layout_F00F3E
      }}
    >
      <span
        style={{
          fontFamily: '"Maison Neue", sans-serif',
          fontWeight: 400,
          fontSize: '12px',
          lineHeight: '1.333em',
          letterSpacing: '0.0166em',
          textAlign: 'center',
          color: '#D0021B', // Red
        }}
      >
        {label}
      </span>
    </div>
  );
};

export default PriceTag;
