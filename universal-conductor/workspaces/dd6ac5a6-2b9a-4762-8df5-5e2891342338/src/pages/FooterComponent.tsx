import React from 'react';
import Footer from '../components/Footer';

const FooterComponentPage = () => {
  return (
    <div className="min-h-screen bg-white flex flex-col items-center py-20">
      <div className="w-full max-w-[1400px]">
        <h1 className="text-2xl font-['Maison_Neue'] text-[#262626] mb-10 px-[72px]">
          Footer Component Preview
        </h1>
        <Footer />
      </div>
    </div>
  );
};

export default FooterComponentPage;
