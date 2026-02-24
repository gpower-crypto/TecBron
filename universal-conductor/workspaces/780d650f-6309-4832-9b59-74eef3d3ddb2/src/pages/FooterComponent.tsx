import Footer from "../components/Footer";

const FooterComponentPage = () => {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* 
        The Footer component (ID: 4:595) is designed as a fixed-width 1400px component.
        In a real application, it would be at the bottom of every page.
        Here we demonstrate it in isolation with some placeholder content above.
      */}
      <main className="flex-grow flex flex-col items-center justify-center p-20 bg-slate-50 border-b border-slate-200">
        <div className="max-w-2xl text-center">
          <h1 className="font-['Maison_Neue'] text-5xl font-bold text-[#262626] mb-6">
            Storefront Footer
          </h1>
          <p className="font-['Maison_Neue'] text-[#737373] text-xl leading-relaxed">
            The global footer system provides essential navigation, community engagement 
            through the newsletter subscription, and international legal compliance links.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default FooterComponentPage;
