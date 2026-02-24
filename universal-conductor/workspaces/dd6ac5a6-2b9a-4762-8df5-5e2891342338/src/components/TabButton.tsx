import { cn } from "@/lib/utils";

interface TabButtonProps {
  label: string;
  isActive?: boolean;
  onClick?: () => void;
  className?: string;
}

/**
 * TabButton component (ID: 10:2135)
 * A toggle-style button used for switching views.
 */
const TabButton = ({ label, isActive, onClick, className }: TabButtonProps) => {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center justify-center px-3 py-3 bg-[#F5F4F4] transition-all", // layout_X3WWYP / fill 100
        "hover:bg-[#DDDBDC]",
        isActive && "border border-black bg-white", // layout_HCI3VH / stroke 600
        className
      )}
      style={{ minWidth: '91px' }} // layout_CGVRDS
    >
      <span
        className="text-[#262626]"
        style={{
          fontFamily: "'Maison Neue', sans-serif", // Text/200
          fontSize: "12px",
          fontWeight: 400,
          lineHeight: "1.333",
        }}
      >
        {label}
      </span>
    </button>
  );
};

export default TabButton;
