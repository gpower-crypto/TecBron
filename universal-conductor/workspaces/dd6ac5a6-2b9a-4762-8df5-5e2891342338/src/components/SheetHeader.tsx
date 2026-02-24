import React from 'react';

interface SheetHeaderProps {
  label?: string;
  title: string;
  className?: string;
}

/**
 * SheetHeader component based on Figma ID 11:2483.
 * Used as a standardized header for documentation/style-guide sheets.
 */
const SheetHeader: React.FC<SheetHeaderProps> = ({
  label = 'atom',
  title,
  className = '',
}) => {
  return (
    <div
      className={`flex flex-col ${className}`}
      style={{
        gap: '38px',
        padding: '32px 56px',
        width: '100%',
      }}
    >
      {/* Label section (11:2484) */}
      <div
        className="flex flex-row items-center"
        style={{
          gap: '8px',
        }}
      >
        {/* ArrowBendDownRight icon (11:2485) */}
        <svg
          width="14"
          height="14"
          viewBox="0 0 14 14"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M9.625 5.6875L12.25 8.3125L9.625 10.9375"
            stroke="black"
            strokeWidth="0.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M1.75 3.0625V5.6875C1.75 7.13725 2.92525 8.3125 4.375 8.3125H12.25"
            stroke="black"
            strokeWidth="0.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span
          style={{
            fontFamily: '"Helvetica Now Text", sans-serif',
            fontWeight: 300,
            fontSize: '12px',
            lineHeight: '1.47em',
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: '#000000',
          }}
        >
          {label}
        </span>
      </div>

      {/* Title section (11:2490) */}
      <div
        className="flex flex-row items-center border-b-2 border-black"
        style={{
          gap: '16px',
          padding: '24px 0px',
        }}
      >
        {/* Atom icon (11:2491) */}
        <div
          style={{
            width: '38px',
            height: '38px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
          }}
        >
          <svg
            width="38"
            height="38"
            viewBox="0 0 38 38"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle
              cx="19"
              cy="19"
              r="16.84"
              stroke="black"
              strokeWidth="1.5"
            />
            <circle
              cx="19"
              cy="19"
              r="1.485"
              fill="black"
            />
          </svg>
        </div>
        <h2
          style={{
            fontFamily: '"Helvetica Now Text", sans-serif',
            fontWeight: 500,
            fontSize: '24px',
            lineHeight: '1.2em',
            letterSpacing: '-0.04em',
            color: '#000000',
          }}
        >
          {title}
        </h2>
      </div>
    </div>
  );
};

export default SheetHeader;
