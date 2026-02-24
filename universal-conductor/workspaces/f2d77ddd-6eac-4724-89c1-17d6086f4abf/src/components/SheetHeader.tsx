import { FC } from 'react';

interface SheetHeaderProps {
  title: string;
  category?: string;
}

const ArrowBendDownRight = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M9.63 5.69L12.26 8.32L9.63 10.95" stroke="black" strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M1.75 3.06V5.69C1.75 6.38848 2.02741 7.0583 2.52126 7.55214C3.0151 8.04598 3.68491 8.32338 4.3834 8.32338H12.26" stroke="black" strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const AtomIcon = () => (
  <svg width="38" height="38" viewBox="0 0 38 38" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="19" cy="19" r="16.84" stroke="black" strokeWidth="1.5"/>
    <circle cx="19" cy="19" r="16.84" stroke="black" strokeWidth="1.5"/>
    <circle cx="19" cy="19" r="1.485" fill="black"/>
  </svg>
);

const SheetHeader: FC<SheetHeaderProps> = ({ title, category = "atom" }) => {
  return (
    <header className="flex flex-col gap-[38px] px-[56px] py-[32px] w-full bg-white">
      {/* Category Row */}
      <div className="flex flex-row items-center gap-[8px] self-stretch">
        <div className="w-[14px] h-[14px] flex items-center justify-center">
          <ArrowBendDownRight />
        </div>
        <span className="text-black font-light text-[12px] leading-[1.47em] tracking-[0.1em] uppercase font-['Helvetica_Now_Text',_sans-serif]">
          {category}
        </span>
      </div>

      {/* Title Row */}
      <div className="flex flex-row items-center gap-[16px] py-[24px] self-stretch border-b-2 border-black">
        <div className="w-[38px] h-[38px] flex items-center justify-center">
          <AtomIcon />
        </div>
        <h1 className="text-black font-medium text-[24px] leading-[1.2em] tracking-[-0.04em] font-['Helvetica_Now_Text',_sans-serif]">
          {title}
        </h1>
      </div>
    </header>
  );
};

export default SheetHeader;
