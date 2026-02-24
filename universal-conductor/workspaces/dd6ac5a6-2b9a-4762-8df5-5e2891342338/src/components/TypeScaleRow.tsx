import React from 'react';
import { Separator } from "@/components/ui/separator";

interface TypeScaleRowProps {
  label: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * TypeScaleRow component based on Figma ID 11:2503.
 * Represents a row in a typography documentation list with a label and examples.
 */
const TypeScaleRow: React.FC<TypeScaleRowProps> = ({
  label,
  children,
  className = '',
}) => {
  return (
    <div
      className={`flex flex-col self-stretch ${className}`}
      style={{
        gap: '32px',
      }}
    >
      {/* Header section (11:2504) */}
      <div
        className="flex flex-col self-stretch"
        style={{
          gap: '16px',
        }}
      >
        <div
          className="flex flex-row self-stretch items-center"
          style={{
            paddingBottom: '16px',
          }}
        >
          <span
            style={{
              fontFamily: '"Helvetica Now Text", sans-serif',
              fontWeight: 400,
              fontSize: '16px',
              lineHeight: '2em',
              color: '#767676', // fill_O6KFEB
            }}
          >
            {label}
          </span>
        </div>
        <Separator className="bg-[#E4E4E4]" /> {/* stroke_URURJP */}
      </div>

      {/* Examples section (11:2674) */}
      <div
        className="flex flex-row items-stretch self-stretch"
        style={{
          gap: '32px',
        }}
      >
        {children}
      </div>
    </div>
  );
};

export default TypeScaleRow;
