interface SheetHeaderProps {
  title: string;
  subtitle?: string;
}

export default function SheetHeader({ title, subtitle = "atom" }: SheetHeaderProps) {
  return (
    <header className="flex flex-col gap-[38px] px-[56px] py-[32px] w-full bg-white">
      {/* Top Row: Subtitle/Category */}
      <div className="flex flex-row items-center gap-[8px]">
        <div className="w-[14px] h-[14px] relative">
          <svg
            width="14"
            height="14"
            viewBox="0 0 14 14"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M9.63 5.69L12.26 8.32L9.63 10.95"
              stroke="black"
              strokeWidth="0.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M1.75 3.06V5.69C1.75 6.38848 2.02741 7.05838 2.52126 7.55223C3.01511 8.04608 3.68501 8.32348 4.38348 8.32348H12.26"
              stroke="black"
              strokeWidth="0.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <span className="text-[12px] font-light uppercase tracking-[0.1em] text-black font-['Helvetica_Now_Text']">
          {subtitle}
        </span>
      </div>

      {/* Bottom Row: Title with underline */}
      <div className="flex flex-row items-center gap-[16px] py-[24px] border-b-2 border-black">
        <div className="w-[38px] h-[38px] relative flex items-center justify-center">
          <svg
            width="38"
            height="38"
            viewBox="0 0 38 38"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle
              cx="19"
              cy="19"
              r="16.84"
              stroke="black"
              strokeWidth="1.5"
            />
            <circle
              cx="19"
              cy="19"
              r="16.84"
              stroke="black"
              strokeWidth="1.5"
              transform="rotate(-45 19 19)"
            />
            <circle cx="19" cy="19" r="1.485" fill="black" />
          </svg>
        </div>
        <h1 className="text-[24px] font-medium tracking-[-0.04em] text-black font-['Helvetica_Now_Text']">
          {title}
        </h1>
      </div>
    </header>
  );
}
