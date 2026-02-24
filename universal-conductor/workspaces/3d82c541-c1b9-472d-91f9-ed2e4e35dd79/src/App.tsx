import { Routes, Route } from 'react-router-dom';

// Placeholder Home component
const Home = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background text-foreground p-4">
      <h1 className="text-4xl font-bold mb-4">Fashion E-commerce</h1>
      <p className="text-muted-foreground">Welcome to our store. Home page placeholder.</p>
    </div>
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
