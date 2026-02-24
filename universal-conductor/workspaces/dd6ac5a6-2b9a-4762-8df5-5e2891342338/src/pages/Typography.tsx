import SheetHeader from "@/components/SheetHeader";
import TypeScaleRow from "@/components/TypeScaleRow";
import ColorSwatch from "@/components/ColorSwatch";
import * as Icons from "@/components/Icon";

const Typography = () => {
  return (
    <div className="min-h-screen bg-white pb-20">
      <SheetHeader title="Typography" category="atom" />

      {/* Main Font Display */}
      <section className="px-[56px] py-[60px] flex flex-row gap-[100px]">
        <div className="w-[1105px]">
          <h2 className="text-black font-['Maison_Neue'] font-normal text-[120px] leading-[1.33]">
            Maison Neue
          </h2>
        </div>
        <div className="w-[700px] flex flex-col gap-[16px]">
          <p className="text-black font-['Maison_Neue'] font-normal text-[70px] leading-[1.33] tracking-[0.02em]">
            AaBb
          </p>
          <p className="text-black font-['Maison_Neue'] font-normal text-[28px] leading-[1.2]">
            Aa Bb Cc Dd Ee Ff Gg Hh Ii Jj Kk Ll Mm Nn Oo Pp Qq Rr Ss tt Uu Vv Ww Xx Yy Zz
            <br />
            0123456789
          </p>
        </div>
      </section>

      {/* Display Scale */}
      <section className="px-[56px] flex flex-col gap-[60px]">
        <TypeScaleRow
          label="Display 900"
          bookText="Display Book"
          demiText="Display Demi"
          bookClassName="text-[160px] leading-[1.1]"
          demiClassName="text-[160px] leading-[1.1] font-semibold"
        />
        <TypeScaleRow
          label="Display 800"
          bookText="Display Book"
          demiText="Display Demi"
          bookClassName="text-[70px] leading-[1.2] tracking-[0.0028em]"
          demiClassName="text-[70px] leading-[1.2] tracking-[0.0028em] font-semibold"
        />
        <TypeScaleRow
          label="Display 700"
          bookText="Display Book"
          demiText="Display Demi"
          bookClassName="text-[64px] leading-[1.125]"
          demiClassName="text-[64px] leading-[1.125] font-semibold"
        />
        <TypeScaleRow
          label="Display 600"
          bookText="Display Book"
          demiText="Display Demi"
          bookClassName="text-[54px] leading-[1.33]"
          demiClassName="text-[54px] leading-[1.33] font-semibold"
        />
        <TypeScaleRow
          label="Display 500"
          bookText="Display Book"
          demiText="Display Demi"
          bookClassName="text-[46px] leading-[1.2] tracking-[0.02em]"
          demiClassName="text-[46px] leading-[1.2] tracking-[0.02em] font-semibold"
        />
        <TypeScaleRow
          label="Display 400"
          bookText="Display Book"
          demiText="Display Demi"
          bookClassName="text-[40px] leading-[1.2] tracking-[0.005em]"
          demiClassName="text-[40px] leading-[1.2] font-semibold"
        />
        <TypeScaleRow
          label="Display 300"
          bookText="Display Book"
          demiText="Display Demi"
          bookClassName="text-[38px] leading-[1.4] tracking-[0.0052em]"
          demiClassName="text-[38px] leading-[1.4] tracking-[0.0052em] font-semibold"
        />
        <TypeScaleRow
          label="Display 200"
          bookText="Display Book"
          demiText="Display Demi"
          bookClassName="text-[32px] leading-[1.25]"
          demiClassName="text-[32px] leading-[1.25] font-semibold"
        />
        <TypeScaleRow
          label="Display 100"
          bookText="Display Book"
          demiText="Display Demi"
          bookClassName="text-[24px] leading-[1.385]"
          demiClassName="text-[24px] leading-[1.385] font-semibold"
        />
      </section>

      {/* Text Scale */}
      <section className="px-[56px] py-[60px] flex flex-col gap-[30px]">
        <TypeScaleRow
          label="Text 400"
          bookText="Text Book"
          demiText="Text Demi"
          bookClassName="text-[16px] leading-[1.5] tracking-[0.04em]"
          demiClassName="text-[16px] leading-[1.5] tracking-[0.0125em] font-semibold"
        />
        <TypeScaleRow
          label="Text 300"
          bookText="Text Book"
          demiText="Text Demi"
          bookClassName="text-[14px] leading-[1.2] tracking-[0.1em]"
          demiClassName="text-[14px] leading-[1.5] tracking-[0.03em] font-semibold"
        />
        <TypeScaleRow
          label="Text 200"
          bookText="Text Book"
          demiText="Text Demi"
          bookClassName="text-[12px] leading-[1.33] tracking-[0.0167em]"
          demiClassName="text-[12px] leading-[1.33] tracking-[0.0167em] font-semibold"
        />
        <TypeScaleRow
          label="Text 100"
          bookText="Text Book"
          demiText="Text Demi"
          bookClassName="text-[10px] leading-[1.6] tracking-[0.1em]"
          demiClassName="text-[10px] leading-[1.6] tracking-[0.06em] font-semibold"
        />
      </section>

      {/* Color Palette Section */}
      <section className="mt-20">
        <SheetHeader title="Color Palette" category="atom" />
        <div className="px-[56px] py-[60px] grid grid-cols-2 gap-x-8 gap-y-12">
          <ColorSwatch name="Timberwolf" hex="#E6DED8" fillColor="#E6DED8" />
          <ColorSwatch name="Red" hex="#D0021B" fillColor="#D0021B" textColor="text-white" />
          <ColorSwatch name="Black" hex="#000000" fillColor="#000000" textColor="text-white" />
          <ColorSwatch name="Grey 500" hex="#262626" fillColor="#262626" textColor="text-white" />
          <ColorSwatch name="Grey 400" hex="#4C4C4B" fillColor="#4C4C4B" textColor="text-white" />
          <ColorSwatch name="Grey 300" hex="#737373" fillColor="#737373" textColor="text-white" />
          <ColorSwatch name="Grey 200" hex="#DDDBDC" fillColor="#DDDBDC" />
          <ColorSwatch name="Grey 100" hex="#F5F4F4" fillColor="#F5F4F4" />
          <ColorSwatch name="White" hex="#FFFFFF" fillColor="#FFFFFF" className="border border-[#DDDBDC]" />
        </div>
      </section>

      {/* Icons Section */}
      <section className="mt-20">
        <SheetHeader title="Icons" category="atom" />
        <div className="px-[56px] py-[60px] grid grid-cols-6 gap-12">
          <div className="flex flex-col items-center gap-2">
            <Icons.MagnifyingGlass size={32} />
            <span className="text-[12px] text-gray-500">MagnifyingGlass</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Icons.User size={32} />
            <span className="text-[12px] text-gray-500">User</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Icons.ShoppingCartSimple size={32} />
            <span className="text-[12px] text-gray-500">ShoppingCart</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Icons.CaretDown size={32} />
            <span className="text-[12px] text-gray-500">CaretDown</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Icons.CaretLeft size={32} />
            <span className="text-[12px] text-gray-500">CaretLeft</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Icons.CaretRight size={32} />
            <span className="text-[12px] text-gray-500">CaretRight</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Icons.CaretUp size={32} />
            <span className="text-[12px] text-gray-500">CaretUp</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Icons.Plus size={32} />
            <span className="text-[12px] text-gray-500">Plus</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Icons.Minus size={32} />
            <span className="text-[12px] text-gray-500">Minus</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Icons.Check size={32} />
            <span className="text-[12px] text-gray-500">Check</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Icons.ArrowLeft size={32} />
            <span className="text-[12px] text-gray-500">ArrowLeft</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Icons.ArrowRight size={32} />
            <span className="text-[12px] text-gray-500">ArrowRight</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Icons.Star size={32} />
            <span className="text-[12px] text-gray-500">Star</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Icons.StarFilled size={32} />
            <span className="text-[12px] text-gray-500">StarFilled</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Icons.Facebook size={32} />
            <span className="text-[12px] text-gray-500">Facebook</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Icons.Twitter size={32} />
            <span className="text-[12px] text-gray-500">Twitter</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Icons.Linkedin size={32} />
            <span className="text-[12px] text-gray-500">Linkedin</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Icons.List size={32} />
            <span className="text-[12px] text-gray-500">List</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Icons.CheckCircle size={32} />
            <span className="text-[12px] text-gray-500">CheckCircle</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Icons.X size={32} />
            <span className="text-[12px] text-gray-500">X</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Icons.TrashSimple size={32} />
            <span className="text-[12px] text-gray-500">TrashSimple</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Icons.Trash size={32} />
            <span className="text-[12px] text-gray-500">Trash</span>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Typography;
