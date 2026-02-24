import { cn } from "@/lib/utils";
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";

interface ProductColorSwatchProps {
  color: string;
  value: string;
  className?: string;
}

/**
 * ProductColorSwatch Component (ID: 10:1504)
 * A circular color selector for products.
 */
const ProductColorSwatch = ({ color, value, className }: ProductColorSwatchProps) => {
  return (
    <RadioGroupPrimitive.Item
      value={value}
      className={cn(
        "relative w-[20px] h-[20px] rounded-full border border-black focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-black transition-all", // layout_0H82W4 & stroke 600
        className
      )}
    >
      <RadioGroupPrimitive.Indicator className="absolute inset-0 flex items-center justify-center">
        <div 
          className="w-[16px] h-[16px] rounded-full" // layout_6PK5UV
          style={{ backgroundColor: color }}
        />
      </RadioGroupPrimitive.Indicator>
      {/* When not selected, we still show the color but without the inner circle effect or with the inner circle at full size? */}
      {/* In Figma, selected=off (10:1505) has the inner circle (Ellipse 7) at 20x20 (full size) */}
      <div 
        className="absolute inset-0 w-full h-full rounded-full z-[-1]"
        style={{ backgroundColor: color }}
      />
    </RadioGroupPrimitive.Item>
  );
};

export default ProductColorSwatch;
