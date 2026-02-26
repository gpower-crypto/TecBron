import React from "react";
import { Routes, Route } from "react-router-dom";
import Cart from './pages/Cart';

const App = () => {
  return (
    <Routes>
        <Route path="/" element={<Cart />} />
        <Route path="/cart" element={<Cart />} />
    </Routes>
  );
};

export default App;
