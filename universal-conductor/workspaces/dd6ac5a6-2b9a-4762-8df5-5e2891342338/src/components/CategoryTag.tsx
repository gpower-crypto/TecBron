import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface CategoryTagProps {
  label: string;
  variant?: "black" | "white";
  className?: string;
}

const CategoryTag = ({ label, variant = "black", className }: CategoryTagProps) => {
  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-[30px] px-[20px] py-[4px] font-['Maison_Neue'] text-[12px] leading-[1.33] border-[#DDDBDC] transition-colors",
        variant === "black"
          ? "bg-transparent text-black font-semibold"
          : "bg-transparent text-white border-white font-normal py-[8px]",
        className
      )}
    >
      {label}
    </Badge>
  );
};

export default CategoryTag;
