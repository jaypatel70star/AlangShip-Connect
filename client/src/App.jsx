import { Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, MotionConfig, useScroll, useSpring } from 'framer-motion';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import LuxuryCursor from './components/LuxuryCursor';
import AiSupportChatbot from './components/AiSupportChatbot';
import HomePage from './pages/HomePage';
import VesselsPage from './pages/VesselsPage';
import RentShipsPage from './pages/RentShipsPage';
import RentalsPage from './pages/RentalsPage';
import VesselDetailPage from './pages/VesselDetailPage';
import ListVesselPage from './pages/ListVesselPage';
import NegotiationsPage from './pages/NegotiationsPage';
import ContractsPage from './pages/ContractsPage';
import TransactionsPage from './pages/TransactionsPage';
import DashboardPage from './pages/DashboardPage';
import TideSchedulerPage from './pages/TideSchedulerPage';
import AlangPlotsPage from './pages/AlangPlotsPage';
import ComplianceVaultPage from './pages/ComplianceVaultPage';
import ScrapMarketPage from './pages/ScrapMarketPage';
import AdminPanelPage from './pages/AdminPanelPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

const PageWrapper = ({ children }) => (
  <motion.main
    style={{ perspective: 1400, transformOrigin: 'top center' }}
    initial={{ opacity: 0, y: 16, rotateX: 3, scale: 0.99 }}
    animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
    exit={{ opacity: 0, y: -10, rotateX: -2, scale: 0.99 }}
    transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
  >
    {children}
  </motion.main>
);

const App = () => {
  const location = useLocation();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 160, damping: 28, restDelta: 0.001 });

  return (
    <MotionConfig reducedMotion="user">
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <LuxuryCursor />
        <motion.div className="scroll-progress-bar" style={{ scaleX }} aria-hidden="true" />
        <Navbar />
        <div style={{ flex: 1 }}>
          <AnimatePresence mode="wait">
            <Routes location={location} key={location.pathname}>
              <Route path="/" element={<PageWrapper><HomePage /></PageWrapper>} />
              <Route path="/vessels" element={<PageWrapper><VesselsPage /></PageWrapper>} />
              <Route path="/rent-ships" element={<PageWrapper><RentShipsPage /></PageWrapper>} />
              <Route path="/rentals" element={<PageWrapper><RentalsPage /></PageWrapper>} />
              <Route path="/vessels/:id" element={<PageWrapper><VesselDetailPage /></PageWrapper>} />
              <Route path="/list-vessel" element={<PageWrapper><ListVesselPage /></PageWrapper>} />
              <Route path="/negotiations" element={<PageWrapper><NegotiationsPage /></PageWrapper>} />
              <Route path="/contracts" element={<PageWrapper><ContractsPage /></PageWrapper>} />
              <Route path="/transactions" element={<PageWrapper><TransactionsPage /></PageWrapper>} />
              <Route path="/dashboard" element={<PageWrapper><DashboardPage /></PageWrapper>} />
              <Route path="/tide-scheduler" element={<PageWrapper><TideSchedulerPage /></PageWrapper>} />
              <Route path="/alang-plots" element={<PageWrapper><AlangPlotsPage /></PageWrapper>} />
              <Route path="/compliance" element={<PageWrapper><ComplianceVaultPage /></PageWrapper>} />
              <Route path="/scrap-market" element={<PageWrapper><ScrapMarketPage /></PageWrapper>} />
              <Route path="/admin" element={<PageWrapper><AdminPanelPage /></PageWrapper>} />
              <Route path="/login" element={<PageWrapper><LoginPage /></PageWrapper>} />
              <Route path="/register" element={<PageWrapper><RegisterPage /></PageWrapper>} />
            </Routes>
          </AnimatePresence>
        </div>
        <Footer />
        <AiSupportChatbot />
      </div>
    </MotionConfig>
  );
};

export default App;
