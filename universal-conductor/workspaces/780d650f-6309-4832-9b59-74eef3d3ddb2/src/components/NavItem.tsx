import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

interface NavItemProps {
  children: React.ReactNode;
  to: string;
  active?: boolean;
  className?: string;
  activeColor?: string;
}

const NavItem = ({ children, to, active, className, activeColor = "bg-[#262626]" }: NavItemProps) => {
  return (
    <div className={cn("flex flex-col items-center gap-3 px-3 py-5 relative", className)}>
      <Link
        to={to}
        className={cn(
          "text-xs font-normal tracking-[0.016em] leading-[1.33em] transition-colors",
          active ? "text-[#262626]" : "text-[#262626]/70 hover:text-[#262626]"
        )}
      >
        {children}
      </Link>
      {active && (
        <div className={cn("absolute bottom-0 left-3 right-3 h-[2px]", activeColor)} />
      )}
    </div>
  );
};

export default NavItem;
