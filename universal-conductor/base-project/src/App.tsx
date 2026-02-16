import { BrowserRouter, Routes, Route } from 'react-router-dom'

// Pages will be imported here by the generator
// import HomePage from './pages/HomePage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Routes will be added here by the generator */}
        <Route path="/" element={<div className="p-8">Welcome! Your app is ready.</div>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
