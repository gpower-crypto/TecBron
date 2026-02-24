import React from 'react';
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import { cn } from "@/lib/utils";

interface ColorOption {
  id: string;
  hex: string;
  name: string;
}

interface ColorPickerProps {
  options: ColorOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

/**
 * ColorPicker component based on Figma ID 10:1504 (Selection).
 * Uses shadcn/ui RadioGroup primitives for accessibility.
 */
const ColorPicker: React.FC<ColorPickerProps> = ({
  options,
  value,
  onChange,
  className = '',
}) => {
  return (
    <RadioGroupPrimitive.Root
      className={cn("flex flex-row flex-wrap gap-2.5", className)}
      value={value}
      onValueChange={onChange}
    >
      {options.map((option) => (
        <RadioGroupPrimitive.Item
          key={option.id}
          value={option.id}
          id={option.id}
          className="relative flex items-center justify-center w-5 h-5 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-black transition-all"
        >
          {/* Outer circle (Ellipse 6) - Border */}
          <div 
            className={cn(
              "absolute inset-0 rounded-full border border-black transition-opacity",
              value === option.id ? "opacity-100" : "opacity-0"
            )}
          />
          
          {/* Inner circle (Ellipse 7) - Color Fill */}
          <div
            className={cn(
              "rounded-full transition-all duration-200",
              value === option.id ? "w-4 h-4" : "w-5 h-5" // on: 16x16, off: 20x20 (fills the space)
            )}
            style={{ backgroundColor: option.hex }}
          />
        </RadioGroupPrimitive.Item>
      ))}
    </RadioGroupPrimitive.Root>
  );
};

export default ColorPicker;
