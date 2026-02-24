import Footer from '@/components/Footer';

/**
 * FooterComponentPage (ID: 4:595)
 * A page to showcase the Footer component.
 */
const FooterComponentPage = () => {
  return (
    <div className="min-h-screen bg-white flex flex-col items-center py-20">
      <div className="w-full max-w-[1400px] flex flex-col items-center gap-12 px-8">
        <h1 className="text-4xl font-bold font-['Maison_Neue'] text-[#262626]">
          Footer Showcase
        </h1>
        <div className="w-full border border-[#DDDBDC] rounded-sm overflow-hidden shadow-sm">
          <Footer />
        </div>
      </div>
    </div>
  );
};

export default FooterComponentPage;
