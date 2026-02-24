import { Routes, Route } from 'react-router-dom';

const Home = () => {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24 bg-white">
      <h1 className="text-4xl font-bold tracking-tight text-black">Fashion E-commerce</h1>
      <p className="mt-6 text-lg text-gray-600">
        Welcome to the fashion store.
      </p>
    </main>
  );
};

const App = () => {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
    </Routes>
  );
};

export default App;
