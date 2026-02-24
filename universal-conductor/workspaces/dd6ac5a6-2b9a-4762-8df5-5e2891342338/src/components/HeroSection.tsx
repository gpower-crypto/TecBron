import React from 'react';
import { Button } from "@/components/ui/button";

/**
 * HeroSection Component (ID: 11:3388)
 * A large editorial section featuring a high-impact image and a call to action.
 */
const HeroSection: React.FC = () => {
  return (
    <section 
      className="relative flex flex-col justify-center w-full overflow-hidden"
      style={{
        // layout_TNKUNX
        paddingTop: '275px',
        paddingRight: '632px',
        paddingBottom: '275px',
        paddingLeft: '32px',
        gap: '10px',
        // fill_6B098V
        backgroundImage: 'url("https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=2070&auto=format&fit=crop")',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        minHeight: '758px',
      }}
    >
      {/* Content Container (11:3389) */}
      <div 
        className="flex flex-col items-center z-10"
        style={{
          // layout_2BY49O
          width: '632px',
          gap: '30px',
        }}
      >
        {/* Text Group (11:3390) */}
        <div 
          className="flex flex-col items-center self-stretch"
          style={{
            // layout_D1GH69
            gap: '14px',
          }}
        >
          {/* Your Cozy Era (11:3391) */}
          <h1 
            style={{
              // Display/500
              fontFamily: '"Maison Neue", sans-serif',
              fontWeight: 400,
              fontSize: '46px',
              lineHeight: '1.2',
              letterSpacing: '0.02em',
              textAlign: 'center',
              color: '#FFFFFF',
            }}
          >
            Your Cozy Era
          </h1>

          {/* Subtitle (11:3392) */}
          <p 
            style={{
              // Display/100
              fontFamily: '"Maison Neue", sans-serif',
              fontWeight: 400,
              fontSize: '24px',
              lineHeight: '1.385',
              textAlign: 'center',
              color: '#FFFFFF',
              whiteSpace: 'pre-line',
            }}
          >
            Get peak comfy-chic{"\n"}with new winter essentials.
          </p>
        </div>

        {/* Button (11:3393) */}
        <Button 
          variant="secondary"
          className="rounded-none uppercase transition-all hover:bg-white/90"
          style={{
            // layout_OSQR8V
            width: '240px',
            padding: '12px 0px',
            backgroundColor: '#FFFFFF',
            color: '#262626', // fill 500
            // Text/300
            fontFamily: '"Maison Neue", sans-serif',
            fontWeight: 400,
            fontSize: '14px',
            lineHeight: '1.2',
            letterSpacing: '0.1em',
            height: 'auto',
          }}
        >
          SHOP NOW
        </Button>
      </div>
    </section>
  );
};

export default HeroSection;
