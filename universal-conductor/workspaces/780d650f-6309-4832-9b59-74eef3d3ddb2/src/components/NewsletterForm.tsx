import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import ArrowRight from "./ArrowRight";

const NewsletterForm = () => {
  return (
    <div className="flex flex-row p-[20px] items-start">
      <div className="flex flex-row items-center gap-[10px] py-[18px] px-[15px] w-[388px] bg-white border border-[#DDDBDC]">
        <Input
          type="email"
          placeholder="Email Address"
          className="h-auto p-0 border-none shadow-none focus-visible:ring-0 font-['Maison_Neue'] font-normal text-[14px] leading-[1.2em] tracking-[0.1em] text-[#737373] placeholder:text-[#737373] bg-transparent"
        />
      </div>
      <Button
        variant="ghost"
        className="flex flex-row items-center justify-center gap-[10px] py-[14.5px] px-[14px] h-[53px] w-[53px] bg-[#262626] hover:bg-[#262626]/90 border border-[#262626] rounded-none transition-colors"
      >
        <ArrowRight color="white" className="w-[24px] h-[24px]" />
      </Button>
    </div>
  );
};

export default NewsletterForm;
