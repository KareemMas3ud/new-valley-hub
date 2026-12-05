import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import AttractionsPage from './pages/AttractionsPage';
import AttractionDetailPage from './pages/AttractionDetailPage';
import ServicesPage from './pages/ServicesPage';
import HotelsPage from './pages/HotelsPage';
import MapPage from './pages/MapPage';
import PlannerPage from './pages/PlannerPage';
import MarketplacePage from './pages/MarketplacePage';
import VirtualMuseumPage from './pages/VirtualMuseumPage';
import SouvenirPage from './pages/SouvenirPage';
import ContactPage from './pages/ContactPage';
import SearchResults from './pages/SearchResults';
import MyTrips from './pages/MyTrips';
import OfflineIndicator from './components/OfflineIndicator';
import SOSButton from './components/SOSButton';
import ChatbotWidget from './components/ChatbotWidget';
import BackToTop from './components/BackToTop';
import Breadcrumbs from './components/Breadcrumbs';

import './index.css';

const NotFoundPage = () => {
  const { t } = useLanguage();
  return (
    <div
      className="min-h-[70vh] flex flex-col items-center justify-center text-center px-6 py-20"
      style={{ backgroundColor: 'var(--bg-primary)' }}
    >
      <span className="material-symbols-outlined text-7xl mb-4 opacity-50" style={{ color: 'var(--accent)' }}>
        explore_off
      </span>
      <h1 className="text-display-md mb-3" style={{ color: 'var(--text-primary)' }}>
        {t('notFound.title')}
      </h1>
      <p className="text-body-lg max-w-md mb-8" style={{ color: 'var(--text-secondary)' }}>
        {t('notFound.desc')}
      </p>
      <Link
        to="/"
        className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full text-label-sm uppercase tracking-widest font-bold shadow-md hover:opacity-90"
        style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
      >
        <span className="material-symbols-outlined text-[18px]">home</span>
        {t('notFound.cta')}
      </Link>
    </div>
  );
};

const AppLayout = () => {
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <div
      className="min-h-screen overflow-x-hidden flex flex-col theme-transition"
      style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
    >
      <OfflineIndicator />
      <SOSButton />
      <ChatbotWidget />
      <Navbar />
      <main className={`${isHome ? '' : 'pt-20'} flex-grow`}>
        <Breadcrumbs />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/attractions" element={<AttractionsPage />} />
          <Route path="/attractions/:id" element={<AttractionDetailPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/hotels" element={<HotelsPage />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/planner" element={<PlannerPage />} />
          <Route path="/marketplace" element={<MarketplacePage />} />
          <Route path="/museum" element={<VirtualMuseumPage />} />
          <Route path="/souvenir" element={<SouvenirPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/search" element={<SearchResults />} />
          <Route path="/my-trips" element={<MyTrips />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
      <BackToTop />
    </div>
  );
};

function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <Router>
            <AppLayout />
          </Router>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

export default App;
