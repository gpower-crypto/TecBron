import { Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import AboutPage from './pages/AboutPage'; // Import AboutPage

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/about" element={<AboutPage />} /> {/* Add route for AboutPage */}
    </Routes>
  );
}

export default App;
