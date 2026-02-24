import React from 'react';

/**
 * Logo component based on Figma ID 3:100.
 * SVG-based logo for the Everlane-style fashion site.
 */
const Logo: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div className={`flex items-center ${className}`} style={{ width: '127.62px', height: '14px' }}>
      <svg
        width="128"
        height="14"
        viewBox="0 0 128 14"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M49.52 0H61.75V14H49.52V0Z" fill="#262626" />
        <path d="M98.32 0.01L110.77 0.01L110.77 14L98.32 14L98.32 0.01Z" fill="#262626" />
        <path d="M32.82 0.03L43.85 0.03L43.85 13.95L32.82 13.95L32.82 0.03Z" fill="#262626" />
        <path d="M116.59 0.07L127.63 0.07L127.63 13.96L116.59 13.96L116.59 0.07Z" fill="#262626" />
        <path d="M-0.01 0.05L11.05 0.05L11.05 13.93L-0.01 13.93L-0.01 0.05Z" fill="#262626" />
        <path d="M80.2 -0.01L94.14 -0.01L94.14 14L80.2 14L80.2 -0.01Z" fill="#262626" />
        <path d="M14.91 0.01L28.93 0.01L28.93 14L14.91 14L14.91 0.01Z" fill="#262626" />
        <path d="M67.05 0.05L77.14 0.05L77.14 13.95L67.05 13.95L67.05 0.05Z" fill="#262626" />
      </svg>
    </div>
  );
};

export default Logo;
