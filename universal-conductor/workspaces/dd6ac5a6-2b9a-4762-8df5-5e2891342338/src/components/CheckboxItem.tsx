import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

interface CheckboxItemProps {
  id: string;
  label: string;
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  className?: string;
}

/**
 * CheckboxItem component (ID: 10:2040)
 * Styled checkbox with a text label.
 */
const CheckboxItem = ({
  id,
  label,
  checked,
  onCheckedChange,
  className,
}: CheckboxItemProps) => {
  return (
    <div className={cn("flex items-center gap-2 py-2", className)}> {/* layout_2Q8TA9 / layout_HP0BBB */}
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        className={cn(
          "w-[32px] h-[32px] rounded-[4px] border-[#000000] border-[0.5px]", // layout_G9CZ90
          "data-[state=checked]:bg-[#000000] data-[state=checked]:text-white"
        )}
      />
      <label
        htmlFor={id}
        className="text-[#000000] cursor-pointer select-none"
        style={{
          fontFamily: "'Maison Neue', sans-serif", // Text/200
          fontSize: "12px",
          fontWeight: 400,
          lineHeight: "1.333",
        }}
      >
        {label}
      </label>
    </div>
  );
};

export default CheckboxItem;
