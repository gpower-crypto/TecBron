import { Button } from "@/components/ui/button";

const HeroSection = () => {
  return (
    <section 
      className="relative flex flex-col justify-center w-full max-w-[1400px] h-auto min-h-[700px] mx-auto bg-cover bg-center bg-no-repeat"
      style={{
        backgroundImage: 'url("https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&q=80&w=1400&h=800")',
        padding: "275px 632px 275px 32px"
      }}
    >
      <div className="flex flex-col items-center gap-[30px] w-[632px]">
        <div className="flex flex-col items-center self-stretch gap-[14px]">
          <h1 className="w-full text-center font-['Maison_Neue'] font-normal text-[46px] leading-[1.2em] tracking-[0.02em] text-white">
            Your Cozy Era
          </h1>
          <p className="w-full text-center font-['Maison_Neue'] font-normal text-[24px] leading-[1.385em] text-white whitespace-pre-line">
            Get peak comfy-chic{"\n"}with new winter essentials.
          </p>
        </div>
        
        <Button 
          className="w-[240px] h-auto py-[12px] px-0 bg-white hover:bg-white/90 text-[#262626] font-['Maison_Neue'] font-normal text-[14px] leading-[1.2em] tracking-[0.1em] rounded-none uppercase"
        >
          SHOP NOW
        </Button>
      </div>
    </section>
  );
};

export default HeroSection;
