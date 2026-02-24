import { cn } from "@/lib/utils";

interface SheetHeaderProps {
  /** The small label above the title, e.g., "atom" */
  type?: string;
  /** The main title of the sheet, e.g., "Typography" */
  title?: string;
  /** Optional additional classes for the container */
  className?: string;
}

/**
 * SheetHeader component (ID: 11:2483)
 * A standardized header for component library sheets and documentation.
 */
const SheetHeader = ({ 
  type = "atom", 
  title = "Typography",
  className 
}: SheetHeaderProps) => {
  return (
    <header className={cn("flex flex-col gap-[38px] px-[56px] py-[32px] w-full bg-white", className)}>
      {/* Upper Row: Type indicator (ID: 11:2484) */}
      <div className="flex flex-row items-center gap-[8px]">
        {/* ArrowBendDownRight Icon (ID: 11:2485) */}
        <div className="w-[14px] h-[14px] flex items-center justify-center">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Path representing the bendy arrow structure (ID: 11:2488, 11:2487) */}
            <path 
              d="M1.75 3.06V8.31C1.75 8.31 1.75 11.37 4.81 11.37H12.25" 
              stroke="#000000" 
              strokeWidth="0.8" 
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path 
              d="M9.63 8.75L12.25 11.37L9.63 14" 
              stroke="#000000" 
              strokeWidth="0.8" 
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        {/* Type label (ID: 11:2489) */}
        <span className="text-[12px] font-[300] leading-[1.47em] tracking-[0.1em] uppercase text-[#000000]">
          {type}
        </span>
      </div>

      {/* Lower Row: Main Title Block (ID: 11:2490) */}
      <div className="flex flex-row items-center gap-[16px] py-[24px] border-b-[2px] border-[#000000]">
        {/* Atom Icon (ID: 11:2491) */}
        <div className="w-[38px] h-[38px] flex items-center justify-center">
          <svg width="38" height="38" viewBox="0 0 38 38" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Outer Ring (ID: 11:2493) */}
            <circle cx="19" cy="19" r="16.84" stroke="#000000" strokeWidth="1.5" />
            {/* Diagonal Ring 1 (ID: 11:2494 approximation) */}
            <ellipse cx="19" cy="19" rx="16.84" ry="6" stroke="#000000" strokeWidth="1.5" transform="rotate(45 19 19)" />
            {/* Diagonal Ring 2 (ID: 11:2494 approximation) */}
            <ellipse cx="19" cy="19" rx="16.84" ry="6" stroke="#000000" strokeWidth="1.5" transform="rotate(-45 19 19)" />
            {/* Center Nucleus (ID: 11:2495) */}
            <circle cx="19" cy="19" r="1.485" fill="#000000" />
          </svg>
        </div>
        {/* Title (ID: 11:2496) */}
        <h1 className="text-[24px] font-[500] leading-[1.2em] tracking-[-0.04em] text-[#000000]">
          {title}
        </h1>
      </div>
    </header>
  );
};

export default SheetHeader;
