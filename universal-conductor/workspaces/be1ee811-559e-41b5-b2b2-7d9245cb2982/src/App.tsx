import { Routes, Route } from 'react-router-dom';

const Home = () => (
  <div className="p-8">
    <h1 className="text-2xl font-bold">Home Placeholder</h1>
  </div>
);

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
    </Routes>
  );
}
