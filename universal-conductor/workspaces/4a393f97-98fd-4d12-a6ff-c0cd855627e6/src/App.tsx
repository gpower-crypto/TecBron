import React from "react";
import { Routes, Route } from "react-router-dom";
import Header from './pages/Header';
import Footer from './pages/Footer';
import ProductDetail from './pages/Product Detail';
import Section01 from './pages/Section 01';
import Section02 from './pages/Section 02';
import Section03 from './pages/Section 03';
import Section04 from './pages/Section 04';

const App = () => {
  return (
    <Routes>
        <Route path="/" element={<Header />} />
        <Route path="/header" element={<Header />} />
        <Route path="/footer" element={<Footer />} />
        <Route path="/product-detail" element={<ProductDetail />} />
        <Route path="/section-01" element={<Section01 />} />
        <Route path="/section-02" element={<Section02 />} />
        <Route path="/section-03" element={<Section03 />} />
        <Route path="/section-04" element={<Section04 />} />
    </Routes>
  );
};

export default App;
