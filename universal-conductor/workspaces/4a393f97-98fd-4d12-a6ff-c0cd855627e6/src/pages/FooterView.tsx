import React from 'react';
import Footer from '@/components/Footer';

const FooterView = () => {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Spacer to push footer to bottom if content is short */}
      <div className="flex-grow bg-white flex items-center justify-center p-20">
        <h1 className="text-4xl font-light text-gray-300">Page Content Placeholder</h1>
      </div>
      <Footer />
    </div>
  );
};

export default FooterView;
