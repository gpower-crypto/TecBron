import React from 'react';
import SheetHeader from '../components/SheetHeader';
import TypeScaleRow from '../components/TypeScaleRow';

const TypographyPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-white pb-20">
      {/* Sheet Header (11:2483) */}
      <SheetHeader title="Typography" />

      <main className="px-14 flex flex-col gap-24">
        {/* Font Intro Section (11:2497) */}
        <section 
          className="flex flex-row gap-[100px] mt-20"
          style={{ width: '2343px' }}
        >
          <div style={{ width: '1105px' }}>
            <h1 style={{
              fontFamily: '"Maison Neue", sans-serif',
              fontWeight: 400,
              fontSize: '120px',
              lineHeight: '1.328em',
              color: '#000000'
            }}>
              Maison Neue
            </h1>
          </div>
          <div className="flex flex-col gap-4" style={{ width: '700px' }}>
            <div style={{
              fontFamily: '"Maison Neue", sans-serif',
              fontWeight: 400,
              fontSize: '70px',
              lineHeight: '1.328em',
              letterSpacing: '0.02em',
              color: '#000000'
            }}>
              AaBb
            </div>
            <div style={{
              fontFamily: '"Maison Neue", sans-serif',
              fontWeight: 400,
              fontSize: '28px',
              lineHeight: '1.2em',
              color: '#000000'
            }}>
              Aa Bb Cc Dd Ee Ff Gg Hh Ii Jj Kk Ll Mm Nn Oo Pp Qq Rr Ss tt Uu Vv Ww Xx Yy Zz<br />
              0123456789
            </div>
          </div>
        </section>

        {/* Display Type Scale (11:2502) */}
        <section className="flex flex-col gap-[60px] mt-10">
          <TypeScaleRow label="Display 900">
            <div className="flex-1" style={{ fontFamily: '"Maison Neue", sans-serif', fontWeight: 400, fontSize: '160px', lineHeight: '1.1em' }}>Display Book</div>
            <div className="flex-1" style={{ fontFamily: '"Maison Neue", sans-serif', fontWeight: 600, fontSize: '160px', lineHeight: '1.1em' }}>Display Demi</div>
          </TypeScaleRow>

          <TypeScaleRow label="Display 800">
            <div className="flex-1" style={{ fontFamily: '"Maison Neue", sans-serif', fontWeight: 400, fontSize: '70px', lineHeight: '1.2em', letterSpacing: '0.0028em' }}>Display Book</div>
            <div className="flex-1" style={{ fontFamily: '"Maison Neue", sans-serif', fontWeight: 600, fontSize: '70px', lineHeight: '1.2em', letterSpacing: '0.0028em' }}>Display Demi</div>
          </TypeScaleRow>

          <TypeScaleRow label="Display 700">
            <div className="flex-1" style={{ fontFamily: '"Maison Neue", sans-serif', fontWeight: 400, fontSize: '64px', lineHeight: '1.125em' }}>Display Book</div>
            <div className="flex-1" style={{ fontFamily: '"Maison Neue", sans-serif', fontWeight: 600, fontSize: '64px', lineHeight: '1.125em' }}>Display Demi</div>
          </TypeScaleRow>

          <TypeScaleRow label="Display 600">
            <div className="flex-1" style={{ fontFamily: '"Maison Neue", sans-serif', fontWeight: 400, fontSize: '54px', lineHeight: '1.333em' }}>Display Book</div>
            <div className="flex-1" style={{ fontFamily: '"Maison Neue", sans-serif', fontWeight: 600, fontSize: '54px', lineHeight: '1.333em' }}>Display Demi</div>
          </TypeScaleRow>

          <TypeScaleRow label="Display 500">
            <div className="flex-1" style={{ fontFamily: '"Maison Neue", sans-serif', fontWeight: 400, fontSize: '46px', lineHeight: '1.2em', letterSpacing: '0.02em' }}>Display Book</div>
            <div className="flex-1" style={{ fontFamily: '"Maison Neue", sans-serif', fontWeight: 600, fontSize: '46px', lineHeight: '1.2em', letterSpacing: '0.02em' }}>Display Demi</div>
          </TypeScaleRow>

          <TypeScaleRow label="Display 400">
            <div className="flex-1" style={{ fontFamily: '"Maison Neue", sans-serif', fontWeight: 400, fontSize: '40px', lineHeight: '1.2em', letterSpacing: '0.005em' }}>Display Book</div>
            <div className="flex-1" style={{ fontFamily: '"Maison Neue", sans-serif', fontWeight: 600, fontSize: '40px', lineHeight: '1.2em' }}>Display Demi</div>
          </TypeScaleRow>

          <TypeScaleRow label="Display 300">
            <div className="flex-1" style={{ fontFamily: '"Maison Neue", sans-serif', fontWeight: 400, fontSize: '38px', lineHeight: '1.4em', letterSpacing: '0.0052em' }}>Display Book</div>
            <div className="flex-1" style={{ fontFamily: '"Maison Neue", sans-serif', fontWeight: 600, fontSize: '38px', lineHeight: '1.4em', letterSpacing: '0.0052em' }}>Display Demi</div>
          </TypeScaleRow>

          <TypeScaleRow label="Display 200">
            <div className="flex-1" style={{ fontFamily: '"Maison Neue", sans-serif', fontWeight: 400, fontSize: '32px', lineHeight: '1.25em' }}>Display Book</div>
            <div className="flex-1" style={{ fontFamily: '"Maison Neue", sans-serif', fontWeight: 600, fontSize: '32px', lineHeight: '1.25em' }}>Display Demi</div>
          </TypeScaleRow>

          <TypeScaleRow label="Display 100">
            <div className="flex-1" style={{ fontFamily: '"Maison Neue", sans-serif', fontWeight: 400, fontSize: '24px', lineHeight: '1.385em' }}>Display Book</div>
            <div className="flex-1" style={{ fontFamily: '"Maison Neue", sans-serif', fontWeight: 600, fontSize: '24px', lineHeight: '1.385em' }}>Display Demi</div>
          </TypeScaleRow>
        </section>

        {/* Text Type Scale (11:2740) */}
        <section className="flex flex-col gap-[30px] mt-10">
          <TypeScaleRow label="Text 400">
            <div className="flex-1" style={{ fontFamily: '"Maison Neue", sans-serif', fontWeight: 400, fontSize: '16px', lineHeight: '1.5em', letterSpacing: '0.04em' }}>Text Book</div>
            <div className="flex-1" style={{ fontFamily: '"Maison Neue", sans-serif', fontWeight: 600, fontSize: '16px', lineHeight: '1.5em', letterSpacing: '0.0125em' }}>Text Demi</div>
          </TypeScaleRow>

          <TypeScaleRow label="Text 300">
            <div className="flex-1" style={{ fontFamily: '"Maison Neue", sans-serif', fontWeight: 400, fontSize: '14px', lineHeight: '1.2em', letterSpacing: '0.1em' }}>Text Book</div>
            <div className="flex-1" style={{ fontFamily: '"Maison Neue", sans-serif', fontWeight: 600, fontSize: '14px', lineHeight: '1.5em', letterSpacing: '0.03em' }}>Text Demi</div>
          </TypeScaleRow>

          <TypeScaleRow label="Text 200">
            <div className="flex-1" style={{ fontFamily: '"Maison Neue", sans-serif', fontWeight: 400, fontSize: '12px', lineHeight: '1.333em', letterSpacing: '0.0166em' }}>Text Book</div>
            <div className="flex-1" style={{ fontFamily: '"Maison Neue", sans-serif', fontWeight: 600, fontSize: '12px', lineHeight: '1.333em', letterSpacing: '0.0166em' }}>Text Demi</div>
          </TypeScaleRow>

          <TypeScaleRow label="Text 100">
            <div className="flex-1" style={{ fontFamily: '"Maison Neue", sans-serif', fontWeight: 400, fontSize: '10px', lineHeight: '1.6em', letterSpacing: '0.1em' }}>Text Book</div>
            <div className="flex-1" style={{ fontFamily: '"Maison Neue", sans-serif', fontWeight: 600, fontSize: '10px', lineHeight: '1.6em', letterSpacing: '0.06em' }}>Text Demi</div>
          </TypeScaleRow>
        </section>
      </main>
    </div>
  );
};

export default TypographyPage;
