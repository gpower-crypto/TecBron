import React from 'react';

interface SectionWrapperProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
}

const SectionWrapper: React.FC<SectionWrapperProps> = ({ children, className = '', id }) => {
  return (
    <section id={id} className={`w-full ${className}`}>
      <div className="max-w-[1440px] mx-auto w-full">
        {children}
      </div>
    </section>
  );
};

export default SectionWrapper;
