import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import CategoryGrid from "@/components/CategoryGrid";
import Footer from "@/components/Footer";

const Home = () => {
  return (
    <div className="flex flex-col min-h-screen bg-white">
      <Header />
      <main className="flex-grow">
        <HeroSection />
        <CategoryGrid />
        {/* Other sections like Product Grid can be added here later */}
      </main>
      <Footer />
    </div>
  );
};

export default Home;
