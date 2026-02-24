import { Separator } from "@/components/ui/separator";

interface TypeScaleRowProps {
  label: string;
  bookText: string;
  bookClassName: string;
  demiText: string;
  demiClassName: string;
}

export default function TypeScaleRow({
  label,
  bookText,
  bookClassName,
  demiText,
  demiClassName,
}: TypeScaleRowProps) {
  return (
    <div className="flex flex-col gap-[32px] self-stretch w-full">
      {/* Header Section */}
      <div className="flex flex-col self-stretch">
        <div className="flex flex-row items-center gap-[16px] pb-[16px]">
          <span className="text-[16px] font-normal leading-[2em] text-[#767676] font-['Helvetica_Now_Text']">
            {label}
          </span>
        </div>
        <Separator className="bg-[#E4E4E4]" />
      </div>

      {/* Content Section */}
      <div className="flex flex-row items-stretch self-stretch gap-[32px]">
        {/* Book Variant */}
        <div className="flex-1">
          <p className={`${bookClassName} text-[#000000] font-['Maison_Neue']`}>
            {bookText}
          </p>
        </div>
        {/* Demi Variant */}
        <div className="flex-1">
          <p className={`${demiClassName} text-[#000000] font-['Maison_Neue']`}>
            {demiText}
          </p>
        </div>
      </div>
    </div>
  );
}
