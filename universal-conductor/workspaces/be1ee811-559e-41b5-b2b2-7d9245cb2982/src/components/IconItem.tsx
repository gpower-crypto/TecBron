import { cn } from "@/lib/utils";

interface IconItemProps {
  name?: "MagnifyingGlass" | "User" | "ShoppingCartSimple" | "ArrowRight" | "Plus" | "Minus" | "Check" | "X" | "Trash";
  className?: string;
  strokeColor?: string;
}

export default function IconItem({ 
  name = "MagnifyingGlass", 
  className,
  strokeColor = "#262626" 
}: IconItemProps) {
  const icons = {
    MagnifyingGlass: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="11" cy="11" r="8" stroke={strokeColor} strokeWidth="2" />
        <path d="M16.65 16.65L21 21" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
    User: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M20 21C20 18.2386 16.4183 16 12 16C7.58172 16 4 18.2386 4 21" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="7" r="4" stroke={strokeColor} strokeWidth="2" />
      </svg>
    ),
    ShoppingCartSimple: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M1 1H4.5L7.5 15H19L22 4H5.5" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="9" cy="20" r="1.5" fill={strokeColor} />
        <circle cx="18" cy="20" r="1.5" fill={strokeColor} />
      </svg>
    ),
    ArrowRight: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M3.75 12H20.25" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M13.5 5.25L20.25 12L13.5 18.75" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    Plus: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 3.75V20.25" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
        <path d="M3.75 12H20.25" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
    Minus: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M3.75 12H20.25" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
    Check: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M3.75 12.75L9.75 18.75L21 6.75" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    X: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M5.25 5.25L18.75 18.75" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
        <path d="M18.75 5.25L5.25 18.75" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
    Trash: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M3.75 5.25H20.25" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
        <path d="M8.25 2.25H15.75" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
        <path d="M5.25 5.25V20.25C5.25 21.0784 5.92157 21.75 6.75 21.75H17.25C18.0784 21.75 18.75 21.0784 18.75 20.25V5.25" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
        <path d="M9.75 9.75V15.75" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
        <path d="M14.25 9.75V15.75" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
      </svg>
    )
  };

  return (
    <div className={cn("w-[24px] h-[24px] flex items-center justify-center", className)}>
      {icons[name] || icons.MagnifyingGlass}
    </div>
  );
}
