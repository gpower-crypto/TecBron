import React from "react";
import { Routes, Route } from "react-router-dom";
import Header from './pages/Header';
import Search from './pages/Search';
import Section01 from './pages/Section 01';
import Section02 from './pages/Section 02';

const App = () => {
  return (
    <Routes>
        <Route path="/" element={<Header />} />
        <Route path="/header" element={<Header />} />
        <Route path="/search" element={<Search />} />
        <Route path="/section-01" element={<Section01 />} />
        <Route path="/section-02" element={<Section02 />} />
    </Routes>
  );
};

export default App;
