import { cn } from "@/lib/utils";

interface ArrowRightProps {
  className?: string;
  strokeColor?: string;
}

const ArrowRight = ({ className, strokeColor = "white" }: ArrowRightProps) => {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("flex-shrink-0", className)}
    >
      <path
        d="M3.75 12H20.25"
        stroke={strokeColor}
        strokeWidth="1"
        strokeLinecap="square"
      />
      <path
        d="M13.5 5.25L20.25 12L13.5 18.75"
        stroke={strokeColor}
        strokeWidth="1"
        strokeLinecap="square"
      />
    </svg>
  );
};

export default ArrowRight;
