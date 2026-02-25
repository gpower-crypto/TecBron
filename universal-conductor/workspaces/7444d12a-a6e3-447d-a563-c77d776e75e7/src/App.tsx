import { Routes, Route } from 'react-router-dom';

const Home = () => (
  <div className="flex items-center justify-center min-h-screen">
    <h1 className="text-2xl font-bold">Home Page Placeholder</h1>
  </div>
);

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
    </Routes>
  );
}

export default App;
