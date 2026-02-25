import { Routes, Route } from 'react-router-dom';
import { Toaster } from "@/components/ui/toaster";

const App = () => {
  return (
    <>
      <Routes>
        <Route 
          path="/" 
          element={
            <div className="flex items-center justify-center min-h-screen bg-background text-foreground">
              <h1 className="text-2xl font-bold">Home Page Placeholder</h1>
            </div>
          } 
        />
      </Routes>
      <Toaster />
    </>
  );
};

export default App;
