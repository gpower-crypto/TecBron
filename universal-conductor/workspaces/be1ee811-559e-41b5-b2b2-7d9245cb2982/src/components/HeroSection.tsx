import { Button } from "@/components/ui/button";

export default function HeroSection() {
  return (
    <section
      className="relative flex flex-col justify-center gap-[10px] pt-[275px] pb-[275px] pl-[32px] pr-[632px] w-full min-w-[1400px] bg-cover bg-no-repeat bg-center"
      style={{
        backgroundImage:
          "url('https://figma-alpha.s3.us-west-2.amazonaws.com/images/0ef063e221789aea906ba80e8aeb75a1f09bc8d6')",
      }}
    >
      <div className="flex flex-col items-center gap-[30px] w-[632px]">
        <div className="flex flex-col items-center self-stretch gap-[14px]">
          <h1 className="w-full text-white text-center text-[46px] font-normal leading-[1.2em] tracking-[0.02em] font-['Maison_Neue']">
            Your Cozy Era
          </h1>
          <p className="w-full text-white text-center text-[24px] font-normal leading-[1.385em] font-['Maison_Neue'] whitespace-pre-line">
            Get peak comfy-chic
            {"\n"}
            with new winter essentials.
          </p>
        </div>
        <Button
          className="w-[240px] h-auto py-[12px] px-0 bg-white hover:bg-white/90 text-[#262626] text-[14px] font-normal leading-[1.2em] tracking-[0.1em] font-['Maison_Neue'] rounded-none"
        >
          SHOP NOW
        </Button>
      </div>
    </section>
  );
}
