import { Button } from "@/components/ui/button";
import ArrowRight from "./ArrowRight";

const Promo = () => {
  return (
    <section 
      className="flex flex-col justify-center items-center gap-[10px] py-[160px] px-0 w-full bg-cover bg-center bg-no-repeat"
      style={{ 
        backgroundImage: `url('https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&q=80&w=1400')` // fill_J6TKYL placeholder
      }}
    >
      <div className="flex flex-col items-center gap-[30px]">
        <h2 className="font-['Maison_Neue'] font-normal text-[46px] leading-[1.2em] tracking-[0.02em] text-center text-white">
          Up to 50% Off
        </h2>
        
        <Button 
          variant="secondary"
          className="flex items-center justify-center gap-[10px] py-[12px] px-[24px] h-auto bg-white hover:bg-white/90 text-[#262626] font-['Maison_Neue'] font-normal text-[14px] leading-[1.2em] tracking-[0.1em] rounded-none uppercase"
        >
          <span>SHOP SALE</span>
          <ArrowRight className="w-[16px] h-[16px] text-[#262626]" />
        </Button>
      </div>
    </section>
  );
};

export default Promo;
