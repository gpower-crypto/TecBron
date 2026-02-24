import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface TagProps {
  children: React.ReactNode;
  variant?: "category-black" | "category-white" | "product" | "price";
  className?: string;
}

/**
 * Tag component (ID: 10:1174, 10:1537, 10:1547)
 * Generic tag component for categories, product attributes, and prices.
 */
const Tag = ({ children, variant = "product", className }: TagProps) => {
  const variants = {
    "category-black": "bg-transparent border border-[#DDDBDC] text-[#000000] rounded-[30px] px-5 py-1 font-semibold", // 10:926
    "category-white": "bg-transparent border border-white text-white rounded-[30px] px-5 py-2 font-normal", // 10:1175
    "product": "bg-transparent border border-[#DDDBDC] text-[#737373] px-2 py-[6px] rounded-none text-[10px]", // 10:1537
    "price": "bg-white text-[#D0021B] px-[6px] py-[4px] rounded-none", // 10:1547
  };

  const style = {
    fontFamily: "'Maison Neue', sans-serif",
    fontSize: variant.includes("category") ? "12px" : "10px",
    letterSpacing: variant === "product" ? "0.1em" : "normal",
  };

  return (
    <div
      className={cn(
        "inline-flex items-center justify-center uppercase",
        variants[variant],
        className
      )}
      style={style}
    >
      {children}
    </div>
  );
};

export default Tag;
