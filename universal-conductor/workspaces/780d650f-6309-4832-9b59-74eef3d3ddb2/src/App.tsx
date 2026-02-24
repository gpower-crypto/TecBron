import { Routes, Route, Link } from "react-router-dom";
import HeaderComponentPage from "./pages/HeaderComponent";
import FooterComponentPage from "./pages/FooterComponent";
import NavigationStatePage from "./pages/NavigationStatePage";

function App() {
  return (
    <Routes>
      <Route path="/header-component" element={<HeaderComponentPage />} />
      <Route path="/footer-component" element={<FooterComponentPage />} />
      <Route path="/navigation-state" element={<NavigationStatePage />} />
      <Route
        path="/"
        element={
          <div className="flex flex-col min-h-screen bg-white">
            <div className="flex flex-col items-center justify-center py-20 gap-6 bg-slate-50 border-b">
              <h1 className="text-5xl font-extrabold tracking-tight text-slate-900 uppercase font-['Maison_Neue']">
                Fashion Storefront
              </h1>
              <nav className="flex flex-wrap justify-center gap-4">
                <Link 
                  to="/header-component" 
                  className="px-6 py-3 bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-all text-slate-600 font-medium font-['Maison_Neue']"
                >
                  Header Demo
                </Link>
                <Link 
                  to="/footer-component" 
                  className="px-6 py-3 bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-all text-slate-600 font-medium font-['Maison_Neue']"
                >
                  Footer Demo
                </Link>
                <Link 
                  to="/navigation-state" 
                  className="px-6 py-3 bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-all text-slate-600 font-medium font-['Maison_Neue']"
                >
                  Navigation State Demo
                </Link>
              </nav>
            </div>
            
            <main className="flex-grow">
            </main>
          </div>
        }
      />
    </Routes>
  );
}

export default App;
