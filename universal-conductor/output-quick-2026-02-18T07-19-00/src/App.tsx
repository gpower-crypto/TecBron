import { Routes, Route } from 'react-router-dom';
import SignUpPage from './pages/SignUpPage';

function App() {
  return (
    <Routes>
      <Route path="/" element={<SignUpPage />} />
      <Route path="/signup" element={<SignUpPage />} />
      {/* Add other routes here */}
    </Routes>
  );
}

export default App;
