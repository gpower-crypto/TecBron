import { Routes, Route } from 'react-router-dom';
import HeroSection from './components/HeroSection';
import CategoryGrid from './components/CategoryGrid';

// Placeholder Home component
const Home = () => {
  return (
    <div className="flex flex-col w-full">
      <HeroSection />
      <CategoryGrid />
    </div>
  );
};

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      {/* Add more routes here as they are developed */}
    </Routes>
  );
}

export default App;
