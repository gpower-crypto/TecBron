import React from 'react';

interface ProductTagProps {
  label: string;
  className?: string;
}

/**
 * ProductTag component based on Figma ID 10:1537.
 * Used for generic product attributes or tags.
 */
const ProductTag: React.FC<ProductTagProps> = ({ label, className = '' }) => {
  return (
    <div
      className={`inline-flex items-center justify-center border border-[#DDDBDC] ${className}`}
      style={{
        padding: '6px 8px', // layout_CRJASY
        gap: '10px',        // layout_CRJASY
      }}
    >
      <span
        style={{
          fontFamily: '"Maison Neue", sans-serif',
          fontWeight: 400,
          fontSize: '10px',
          lineHeight: '1.6em',
          letterSpacing: '0.1em',
          textAlign: 'center',
          color: '#737373', // 300 style
        }}
      >
        {label}
      </span>
    </div>
  );
};

export default ProductTag;
