import SheetHeader from "@/components/SheetHeader";
import TypeScaleRow from "@/components/TypeScaleRow";

export default function TypographyPage() {
  return (
    <div className="flex flex-col min-h-screen bg-white">
      <SheetHeader title="Typography" />
      
      <main className="flex flex-col gap-[100px] px-[56px] py-[60px]">
        {/* Maison Neue Intro */}
        <div className="flex flex-row gap-[100px] items-start">
          <h2 className="text-[120px] font-normal leading-[1.328em] text-black font-['Maison_Neue'] w-[1105px]">
            Maison Neue
          </h2>
          <div className="flex flex-col gap-[16px] w-[700px]">
            <p className="text-[70px] font-normal leading-[1.328em] tracking-[0.02em] text-black font-['Maison_Neue']">
              AaBb
            </p>
            <p className="text-[28px] font-normal leading-[1.2em] text-black font-['Maison_Neue']">
              Aa Bb Cc Dd Ee Ff Gg Hh Ii Jj Kk Ll Mm Nn Oo Pp Qq Rr Ss tt Uu Vv Ww Xx Yy Zz
              {"\n"}0123456789
            </p>
          </div>
        </div>

        {/* Display Scale */}
        <div className="flex flex-col gap-[60px]">
          <TypeScaleRow
            label="Display 900"
            bookText="Display Book"
            bookClassName="text-[160px] font-normal leading-[1.1em]"
            demiText="Display Demi"
            demiClassName="text-[160px] font-semibold leading-[1.1em]"
          />
          <TypeScaleRow
            label="Display 800"
            bookText="Display Book"
            bookClassName="text-[70px] font-normal leading-[1.2em] tracking-[0.0028em]"
            demiText="Display Demi"
            demiClassName="text-[70px] font-semibold leading-[1.2em] tracking-[0.0028em]"
          />
          <TypeScaleRow
            label="Display 700"
            bookText="Display Book"
            bookClassName="text-[64px] font-normal leading-[1.125em]"
            demiText="Display Demi"
            demiClassName="text-[64px] font-semibold leading-[1.125em]"
          />
          <TypeScaleRow
            label="Display 600"
            bookText="Display Book"
            bookClassName="text-[54px] font-normal leading-[1.333em]"
            demiText="Display Demi"
            demiClassName="text-[54px] font-semibold leading-[1.333em]"
          />
          <TypeScaleRow
            label="Display 500"
            bookText="Display Book"
            bookClassName="text-[46px] font-normal leading-[1.2em] tracking-[0.02em]"
            demiText="Display Demi"
            demiClassName="text-[46px] font-semibold leading-[1.2em] tracking-[0.02em]"
          />
          <TypeScaleRow
            label="Display 400"
            bookText="Display Book"
            bookClassName="text-[40px] font-normal leading-[1.2em] tracking-[0.005em]"
            demiText="Display Demi"
            demiClassName="text-[40px] font-semibold leading-[1.2em]"
          />
          <TypeScaleRow
            label="Display 300"
            bookText="Display Book"
            bookClassName="text-[38px] font-normal leading-[1.4em] tracking-[0.0052em]"
            demiText="Display Demi"
            demiClassName="text-[38px] font-semibold leading-[1.4em] tracking-[0.0052em]"
          />
          <TypeScaleRow
            label="Display 200"
            bookText="Display Book"
            bookClassName="text-[32px] font-normal leading-[1.25em]"
            demiText="Display Demi"
            demiClassName="text-[32px] font-semibold leading-[1.25em]"
          />
          <TypeScaleRow
            label="Display 100"
            bookText="Display Book"
            bookClassName="text-[24px] font-normal leading-[1.385em]"
            demiText="Display Demi"
            demiClassName="text-[24px] font-semibold leading-[1.385em]"
          />
        </div>

        {/* Text Scale */}
        <div className="flex flex-col gap-[30px]">
          <TypeScaleRow
            label="Text 400"
            bookText="Text Book"
            bookClassName="text-[16px] font-normal leading-[1.5em] tracking-[0.04em]"
            demiText="Text Demi"
            demiClassName="text-[16px] font-semibold leading-[1.5em] tracking-[0.0125em]"
          />
          <TypeScaleRow
            label="Text 300"
            bookText="Text Book"
            bookClassName="text-[14px] font-normal leading-[1.2em] tracking-[0.1em]"
            demiText="Text Demi"
            demiClassName="text-[14px] font-semibold leading-[1.5em] tracking-[0.03em]"
          />
          <TypeScaleRow
            label="Text 200"
            bookText="Text Book"
            bookClassName="text-[12px] font-normal leading-[1.333em] tracking-[0.0167em]"
            demiText="Text Demi"
            demiClassName="text-[12px] font-semibold leading-[1.333em] tracking-[0.0167em]"
          />
          <TypeScaleRow
            label="Text 100"
            bookText="Text Book"
            bookClassName="text-[10px] font-normal leading-[1.6em] tracking-[0.1em]"
            demiText="Text Demi"
            demiClassName="text-[10px] font-semibold leading-[1.6em] tracking-[0.06em]"
          />
        </div>
      </main>
    </div>
  );
}
