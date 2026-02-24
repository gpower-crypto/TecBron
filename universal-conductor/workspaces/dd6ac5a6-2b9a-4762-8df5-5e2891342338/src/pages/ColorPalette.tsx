import SheetHeader from "@/components/SheetHeader";
import ColorSwatch from "@/components/ColorSwatch";

/**
 * ColorPalette Page (ID: 11:2583)
 * Displays the project's color system and brand colors.
 */
const ColorPalette = () => {
  const colors = [
    { hex: "#E6DED8", label: "Timberwolf", textColor: "black" as const },
    { hex: "#D0021B", label: "Red", textColor: "white" as const },
    { hex: "#000000", label: "600", textColor: "white" as const },
    { hex: "#262626", label: "500", textColor: "white" as const },
    { hex: "#4C4C4B", label: "400", textColor: "white" as const },
    { hex: "#737373", label: "300", textColor: "white" as const },
    { hex: "#DDDBDC", label: "200", textColor: "black" as const },
    { hex: "#F5F4F4", label: "100", textColor: "black" as const },
    { hex: "#FFFFFF", label: "White", textColor: "black" as const, showAa: true },
  ];

  return (
    <div className="bg-white min-h-screen pb-20">
      {/* Sheet Header (11:2600) */}
      <SheetHeader title="Color Palette" label="atom" />

      <main className="px-14 flex flex-col gap-12 max-w-[2105px]">
        {/* Theme Section (11:2622, 11:2624) */}
        <div className="flex flex-col gap-2 pt-10">
          <span 
            className="text-[14.8px] text-[#82828A] uppercase tracking-[0.04em]"
            style={{ fontFamily: "'Helvetica Now Text', sans-serif" }} // style_EZV8SW
          >
            Theme
          </span>
          <h1 
            className="text-[40px] font-medium text-black leading-[1.2]"
            style={{ fontFamily: "'Helvetica Now Text', sans-serif" }} // style_96M00F
          >
            Everlane
          </h1>
        </div>

        {/* Swatches Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-10">
          {colors.reverse().map((color, index) => (
            <ColorSwatch
              key={index}
              hex={color.hex}
              label={color.label}
              textColor={color.textColor}
              showAa={color.showAa}
              className="max-w-none" // Allow grid to control width
            />
          ))}
        </div>
      </main>
    </div>
  );
};

export default ColorPalette;
