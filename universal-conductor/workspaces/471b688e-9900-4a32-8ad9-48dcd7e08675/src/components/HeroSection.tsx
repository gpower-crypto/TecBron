import { Button } from "@/components/ui/button";

const HeroSection = () => {
  return (
    <section 
      id="11:3388"
      className="relative w-full max-w-[1400px] mx-auto bg-cover bg-no-repeat bg-center flex flex-col justify-center pt-[275px] pb-[275px] pr-[632px] pl-[32px] gap-[10px]"
      style={{ 
        backgroundImage: `url('https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=1400&auto=format&fit=crop')`,
        backgroundColor: '#262626' 
      }}
    >
      <div id="11:3389" className="flex flex-col items-center w-[632px] gap-[30px]">
        <div id="11:3390" className="flex flex-col items-center self-stretch gap-[14px]">
          <h1 
            id="11:3391" 
            className="w-full text-white text-[46px] leading-[1.2] tracking-[0.02em] text-center font-normal font-sans"
            style={{ fontFamily: 'Maison Neue, sans-serif' }}
          >
            Your Cozy Era
          </h1>
          <p 
            id="11:3392" 
            className="w-full text-white text-[24px] leading-[1.385] text-center font-normal font-sans whitespace-pre-line"
            style={{ fontFamily: 'Maison Neue, sans-serif' }}
          >
            Get peak comfy-chic{"\n"}with new winter essentials.
          </p>
        </div>
        <Button 
          id="11:3393"
          className="w-[240px] h-auto py-[12px] bg-white text-[#262626] hover:bg-white/90 rounded-none text-[14px] leading-[1.2] tracking-[0.1em] font-normal uppercase"
          style={{ fontFamily: 'Maison Neue, sans-serif' }}
        >
          SHOP NOW
        </Button>
      </div>
    </section>
  );
};

export default HeroSection;
