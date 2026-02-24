import ArrowRight from "./ArrowRight";

const PromoBar = () => {
  return (
    <div className="w-full bg-black text-white flex items-center justify-center px-[30px] py-[7px] gap-1 relative min-h-[30px]">
      <div className="flex items-center justify-center gap-1">
        <span className="text-[12px] font-semibold tracking-[0.016em] leading-[1.33em]">
          Get early access on launches and offers.
        </span>
        <button className="text-[12px] font-normal underline tracking-[0.016em] leading-[1.33em] hover:opacity-80">
          Sign Up For Texts
        </button>
        <ArrowRight className="text-white w-3.5 h-3.5" />
      </div>
      
      <div className="absolute right-[30px] flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <div className="w-[21px] h-[15px] bg-white relative overflow-hidden flex items-center justify-center border border-[#DDDBDC]">
             {/* Simplified US Flag SVG */}
             <svg width="21" height="15" viewBox="0 0 21 15" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect width="21" height="15" fill="white"/>
                <rect width="21" height="2" fill="#B12537"/>
                <rect y="4" width="21" height="2" fill="#B12537"/>
                <rect y="8" width="21" height="2" fill="#B12537"/>
                <rect y="12" width="21" height="2" fill="#B12537"/>
                <rect width="9" height="7" fill="#3C3C6D"/>
             </svg>
          </div>
          <span className="text-[12px] font-normal tracking-[0.016em] leading-[1.33em]">USD</span>
        </div>
      </div>
    </div>
  );
};

export default PromoBar;
