import React from 'react';

interface ColorSwatchProps {
  backgroundColor: string;
  textColor: string;
  label?: string;
  hexValue: string;
  className?: string;
}

/**
 * ColorSwatch component based on Figma ID 11:2592.
 * Represents a color block with its HEX value.
 */
const ColorSwatch: React.FC<ColorSwatchProps> = ({
  backgroundColor,
  textColor,
  label = 'HEX',
  hexValue,
  className = '',
}) => {
  return (
    <div
      className={`flex flex-col justify-end ${className}`}
      style={{
        backgroundColor,
        borderRadius: '30.78px',
        width: '824px',
        height: '256px',
        padding: '19.7px 22.78px',
      }}
    >
      <div
        className="flex flex-row items-center"
        style={{
          gap: '4.92px',
          color: textColor,
        }}
      >
        <span
          style={{
            fontFamily: '"Helvetica Now Text", sans-serif',
            fontWeight: 500,
            fontSize: '14.77px',
            lineHeight: '1.2',
            letterSpacing: '-0.04em',
          }}
        >
          {label}
        </span>
        <span
          style={{
            fontFamily: '"Helvetica Now Text", sans-serif',
            fontWeight: 300,
            fontSize: '14.77px',
            lineHeight: '1.2',
            letterSpacing: '-0.04em',
            textTransform: 'uppercase',
          }}
        >
          {hexValue}
        </span>
      </div>
    </div>
  );
};

export default ColorSwatch;
