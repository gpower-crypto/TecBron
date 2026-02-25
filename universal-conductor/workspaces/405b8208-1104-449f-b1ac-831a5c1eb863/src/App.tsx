
import { Routes, Route } from 'react-router-dom';
import HomePage from './pages/HomePage'; // Assuming HomePage will be created

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      {/* Other routes will be added here */}
    </Routes>
  );
}

export default App;
