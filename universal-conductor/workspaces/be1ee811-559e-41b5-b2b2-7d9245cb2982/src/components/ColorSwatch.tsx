interface ColorSwatchProps {
  name: string;
  hex: string;
  fillColor: string;
  textColor?: string;
}

export default function ColorSwatch({
  name,
  hex,
  fillColor,
  textColor = "text-black",
}: ColorSwatchProps) {
  return (
    <div
      className={`flex flex-col justify-end gap-[134.8px] p-[19.7px_22.8px] w-[824px] h-[256px] rounded-[30.78px] ${textColor}`}
      style={{ backgroundColor: fillColor }}
    >
      <div className="flex flex-row items-center self-stretch gap-[4.9px]">
        <span className="text-[14.8px] font-medium tracking-[-0.04em] font-['Helvetica_Now_Text']">
          {name}
        </span>
        <span className="text-[14.8px] font-light uppercase tracking-[-0.04em] font-['Helvetica_Now_Text']">
          {hex}
        </span>
      </div>
    </div>
  );
}
