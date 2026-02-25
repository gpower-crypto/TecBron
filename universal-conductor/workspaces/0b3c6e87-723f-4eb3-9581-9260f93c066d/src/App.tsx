import { Routes, Route } from 'react-router-dom';

function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <div className="flex items-center justify-center min-h-screen bg-background">
            <h1 className="text-2xl font-semibold text-foreground">Welcome! Your app is ready.</h1>
          </div>
        }
      />
    </Routes>
  );
}

export default App;
