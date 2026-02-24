import React from 'react';

interface NavMenuLinksProps {
  title: string;
  links: string[];
}

const NavMenuLinks: React.FC<NavMenuLinksProps> = ({ title, links }) => {
  return (
    <div 
      className="flex flex-col flex-1"
      style={{
        gap: '16px', // layout_ZIJ91A
      }}
    >
      <h4 
        style={{
          // Text/100 - demi
          fontFamily: '"Maison Neue", sans-serif',
          fontWeight: 600,
          fontSize: '10px',
          lineHeight: '1.6em',
          letterSpacing: '0.06em',
          color: '#737373', // 300
          textTransform: 'uppercase',
        }}
      >
        {title}
      </h4>
      <ul className="flex flex-col gap-4">
        {links.map((link, index) => (
          <li key={index}>
            <a 
              href="#" 
              className="hover:underline underline-offset-4"
              style={{
                // Text/300
                fontFamily: '"Maison Neue", sans-serif',
                fontWeight: 400,
                fontSize: '14px',
                lineHeight: '1.2em',
                letterSpacing: '0.1em',
                color: '#262626', // 500
              }}
            >
              {link}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default NavMenuLinks;
