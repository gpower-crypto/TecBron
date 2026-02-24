import { cn } from "@/lib/utils";

interface ColorSwatchProps {
  /** The hex value to display, e.g., "#E6DED8" (ID: 11:2595) */
  hexValue: string;
  /** The background color of the swatch (ID: 11:2592 fills) */
  bgColor: string;
  /** The color of the text labels (ID: 11:2594, 11:2595 fills) */
  labelColor: string;
  /** Optional content displayed at the top of the swatch (e.g., "Aa" in ID: 11:2635) */
  children?: React.ReactNode;
  /** Optional additional classes */
  className?: string;
}

/**
 * ColorSwatch component (ID: 11:2592)
 * A card used in the style guide to display theme colors and their HEX values.
 */
const ColorSwatch = ({
  hexValue,
  bgColor,
  labelColor,
  children,
  className
}: ColorSwatchProps) => {
  return (
    <div 
      className={cn(
        "flex flex-col justify-between p-[19.7px_22.78px] w-[824px] h-[256px] rounded-[30.779px]",
        className
      )}
      style={{ backgroundColor: bgColor }}
    >
      {/* Top section for optional indicators like "Aa" (ID: 11:2635) */}
      <div className="flex justify-end">
        {children}
      </div>

      {/* Bottom section with HEX info (ID: 11:2593) */}
      <div className="flex flex-row items-center gap-[4.92px] w-full">
        {/* HEX Label (ID: 11:2594) */}
        <span 
          className="text-[14.77px] font-[500] leading-[1.2em] tracking-[-0.04em]"
          style={{ color: labelColor }}
        >
          HEX
        </span>
        {/* HEX Value (ID: 11:2595) */}
        <span 
          className="text-[14.77px] font-[300] leading-[1.2em] tracking-[-0.04em] uppercase"
          style={{ color: labelColor }}
        >
          {hexValue}
        </span>
      </div>
    </div>
  );
};

export default ColorSwatch;
