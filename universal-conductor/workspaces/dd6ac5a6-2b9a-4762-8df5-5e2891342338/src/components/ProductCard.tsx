import React, { useState } from 'react';
import PriceTag from './PriceTag';
import ProductTag from './ProductTag';
import ColorPicker from './ColorPicker';
import { cn } from "@/lib/utils";

interface ColorOption {
  id: string;
  hex: string;
  name: string;
}

interface ProductCardProps {
  id: string;
  image: string;
  title: string;
  price: number;
  salePrice?: number;
  colorName: string;
  colors: ColorOption[];
  tags?: string[];
  saleLabel?: string;
  className?: string;
}

/**
 * ProductCard component based on Figma ID 10:1551.
 * Handles sale and tag variants through props.
 */
const ProductCard: React.FC<ProductCardProps> = ({
  image,
  title,
  price,
  salePrice,
  colorName: initialColorName,
  colors,
  tags = [],
  saleLabel,
  className = '',
}) => {
  const [selectedColorId, setSelectedColorId] = useState(colors[0]?.id || '');
  const selectedColor = colors.find(c => c.id === selectedColorId);
  const currentColorName = selectedColor?.name || initialColorName;

  const isSale = !!salePrice;
  const hasTags = tags.length > 0;

  return (
    <div
      className={cn("flex flex-col relative group", className)}
      style={{
        width: '314px', // layout_5G4C6G
        gap: '10px',      // layout_5G4C6G
      }}
    >
      {/* Image Container (10:1481) */}
      <div
        className="w-full relative overflow-hidden bg-[#F5F4F4]"
        style={{
          height: '392px', // layout_H2BQN1
        }}
      >
        <img
          src={image}
          alt={title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {/* Sale Tag Overlay (10:1548) */}
        {isSale && saleLabel && (
          <PriceTag
            label={saleLabel}
            className="absolute top-2 left-2 z-10"
          />
        )}
      </div>

      {/* Info Section (10:1482) */}
      <div className="flex flex-col self-stretch" style={{ gap: '3px' }}>
        <div className="flex flex-row self-stretch items-start justify-between" style={{ padding: '8px 0px', gap: '12px' }}>
          {/* Title (10:1484) */}
          <h3
            className="flex-1"
            style={{
              fontFamily: '"Maison Neue", sans-serif',
              fontWeight: 400,
              fontSize: '12px',
              lineHeight: '1.333em',
              color: '#262626',
            }}
          >
            {title}
          </h3>

          {/* Price Section (10:1500) */}
          <div className="flex flex-row items-center gap-1">
            {isSale ? (
              <>
                <span
                  style={{
                    fontFamily: '"Maison Neue", sans-serif',
                    fontWeight: 400,
                    fontSize: '12px',
                    lineHeight: '1.333em',
                    letterSpacing: '0.0166em',
                    color: '#737373',
                    textDecoration: 'line-through',
                  }}
                >
                  ${price}
                </span>
                <span
                  style={{
                    fontFamily: '"Maison Neue", sans-serif',
                    fontWeight: 600,
                    fontSize: '12px',
                    lineHeight: '1.333em',
                    letterSpacing: '0.0166em',
                    color: '#262626',
                  }}
                >
                  ${salePrice}
                </span>
              </>
            ) : (
              <span
                style={{
                  fontFamily: '"Maison Neue", sans-serif',
                  fontWeight: 600,
                  fontSize: '12px',
                  lineHeight: '1.333em',
                  letterSpacing: '0.0166em',
                  color: '#262626',
                }}
              >
                ${price}
              </span>
            )}
          </div>
        </div>

        {/* Color Name (10:1486) */}
        <span
          className="w-full"
          style={{
            fontFamily: '"Maison Neue", sans-serif',
            fontWeight: 400,
            fontSize: '12px',
            lineHeight: '1.333em',
            color: '#737373',
            height: '16px',
          }}
        >
          {currentColorName}
        </span>
      </div>

      {/* Color Picker (10:1522) */}
      <div className="flex flex-row items-center self-stretch" style={{ gap: '10px' }}>
        <ColorPicker
          options={colors}
          value={selectedColorId}
          onChange={setSelectedColorId}
        />
      </div>

      {/* Tags Section (10:1542) */}
      {hasTags && (
        <div className="flex flex-row flex-wrap self-stretch" style={{ gap: '8px' }}>
          {tags.map((tag, idx) => (
            <ProductTag key={idx} label={tag} />
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductCard;
