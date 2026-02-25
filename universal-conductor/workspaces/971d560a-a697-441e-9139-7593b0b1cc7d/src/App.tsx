import { Routes, Route } from 'react-router-dom';

function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <div className="flex items-center justify-center min-h-screen bg-background text-foreground">
            <h1 className="text-4xl font-bold">Home Page Placeholder</h1>
          </div>
        }
      />
    </Routes>
  );
}

export default App;
