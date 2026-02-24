import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

interface ColorPickerProps {
  colors: string[];
  selectedColor: string;
  onColorChange: (color: string) => void;
}

const ColorPicker = ({ colors, selectedColor, onColorChange }: ColorPickerProps) => {
  return (
    <RadioGroup
      value={selectedColor}
      onValueChange={onColorChange}
      className="flex flex-row gap-2"
    >
      {colors.map((color) => (
        <div key={color} className="flex items-center">
          <RadioGroupItem
            value={color}
            id={color}
            className="sr-only"
          />
          <label
            htmlFor={color}
            className={`w-4 h-4 rounded-full cursor-pointer border transition-all ${
              selectedColor === color
                ? "ring-1 ring-offset-1 ring-[#262626] border-transparent"
                : "border-gray-200"
            }`}
            style={{ backgroundColor: color }}
          />
        </div>
      ))}
    </RadioGroup>
  );
};

export default ColorPicker;
