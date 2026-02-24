import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import ArrowRight from "./ArrowRight";

const NewsletterForm = () => {
  return (
    <div className="flex flex-row items-center p-[20px] w-fit">
      <div 
        className="flex flex-row items-center bg-white border border-[#DDDBDC] w-[388px] h-full"
        style={{ padding: '18px 15px' }}
      >
        <Input
          type="email"
          placeholder="Email Address"
          className="border-none bg-transparent p-0 h-auto focus-visible:ring-0 placeholder:text-[#737373] placeholder:font-['Maison_Neue'] placeholder:text-[14px] placeholder:leading-[1.2em] placeholder:tracking-[0.1em] text-[#262626]"
        />
      </div>
      <Button 
        variant="ghost"
        className="bg-[#262626] border border-[#262626] rounded-none hover:bg-[#262626]/90 transition-colors h-full"
        style={{ padding: '14.5px 14px' }}
      >
        <ArrowRight className="w-[24px] h-[24px] text-white" />
      </Button>
    </div>
  );
};

export default NewsletterForm;
