import { Routes, Route } from 'react-router-dom';

const Home = () => (
  <div className="p-8">
    <h1 className="text-4xl font-bold">Home Page</h1>
    <p className="mt-4 text-gray-600">Welcome to the Fashion E-commerce Website.</p>
  </div>
);

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      {/* Additional routes will be added here */}
    </Routes>
  );
}
