import React from 'react';

interface ArrowRightProps {
  size?: number;
  color?: string;
}

export const ArrowRight: React.FC<ArrowRightProps> = ({ size = 14, color = 'currentColor' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      color={color}
    >
      <path
        d="M2.19141 7H11.8081"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7.99999 3.5L11.808 7.30807L7.99999 11.1161"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
