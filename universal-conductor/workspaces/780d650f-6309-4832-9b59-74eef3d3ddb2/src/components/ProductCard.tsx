import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import ColorPicker from "./ColorPicker";
import StarRating from "./StarRating";

interface ProductCardProps {
  id: string;
  title: string;
  price: string;
  originalPrice?: string;
  imageSrc: string;
  badge?: string;
  colors: string[];
  rating: number;
  reviewCount: number;
}

const ProductCard = ({
  title,
  price,
  originalPrice,
  imageSrc,
  badge,
  colors,
  rating,
  reviewCount,
}: ProductCardProps) => {
  const [selectedColor, setSelectedColor] = useState(colors[0]);

  return (
    <div className="flex flex-col gap-3 group">
      <div className="relative aspect-[3/4] overflow-hidden bg-[#F5F4F4]">
        <img
          src={imageSrc}
          alt={title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {badge && (
          <Badge className="absolute top-3 left-3 bg-white text-[#262626] hover:bg-white rounded-none font-['Maison_Neue'] font-semibold text-[10px] tracking-[0.06em] uppercase px-2 py-1">
            {badge}
          </Badge>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex flex-row justify-between items-start">
          <h3 className="font-['Maison_Neue'] font-normal text-sm text-[#262626] flex-1">
            {title}
          </h3>
          <div className="flex flex-col items-end">
            <span className="font-['Maison_Neue'] font-semibold text-sm text-[#262626]">
              {price}
            </span>
            {originalPrice && (
              <span className="font-['Maison_Neue'] font-normal text-xs text-[#737373] line-through">
                {originalPrice}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-row justify-between items-center">
          <ColorPicker
            colors={colors}
            selectedColor={selectedColor}
            onColorChange={setSelectedColor}
          />
          <StarRating rating={rating} count={reviewCount} />
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
