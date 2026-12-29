import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { PageTransition } from './components/layout/PageTransition';
import { ProtectedRoute } from './components/ui/ProtectedRoute';

import { HomePage } from './pages/HomePage';
import { CropDoctorPage } from './pages/CropDoctorPage';
import { CropIdentificationPage } from './pages/CropIdentificationPage';
import { DiseaseDetectionPage } from './pages/DiseaseDetectionPage';
import { CropRecommendationPage } from './pages/CropRecommendationPage';
import { FertilizerRecommendationPage } from './pages/FertilizerRecommendationPage';
import { IrrigationPlannerPage } from './pages/IrrigationPlannerPage';
import { AssistantPage } from './pages/AssistantPage';
import { KnowledgeBasePage } from './pages/KnowledgeBasePage';
import { DashboardPage } from './pages/DashboardPage';
import { AnalysisHistoryPage } from './pages/AnalysisHistoryPage';
import { ProfilePage } from './pages/ProfilePage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { AuthPage } from './pages/AuthPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { MultiAgentPage } from './pages/MultiAgentPage';
import { YieldPredictionPage } from './pages/YieldPredictionPage';
import { SimulatorPage } from './pages/SimulatorPage';
import { DigitalTwinPage } from './pages/DigitalTwinPage';
import { CropCalendarPage } from './pages/CropCalendarPage';
import { FinancialPlanningPage } from './pages/FinancialPlanningPage';
import { KnowledgeGraphPage } from './pages/KnowledgeGraphPage';
import { DiseaseRiskPage } from './pages/DiseaseRiskPage';
import { AerialAnalysisPage } from './pages/AerialAnalysisPage';
import { AnalyticsDashboardPage } from './pages/AnalyticsDashboardPage';

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        {/* Public pages */}
        <Route path="/" element={<PageTransition><HomePage /></PageTransition>} />
        <Route path="/about" element={<PageTransition><AboutPage /></PageTransition>} />
        <Route path="/contact" element={<PageTransition><ContactPage /></PageTransition>} />
        <Route path="/auth" element={<PageTransition><AuthPage /></PageTransition>} />

        {/* Protected Feature Routes (Login or Register required) */}
        <Route path="/crop-doctor" element={<ProtectedRoute><PageTransition><CropDoctorPage /></PageTransition></ProtectedRoute>} />
        <Route path="/crop-identification" element={<ProtectedRoute><PageTransition><CropIdentificationPage /></PageTransition></ProtectedRoute>} />
        <Route path="/disease-detection" element={<ProtectedRoute><PageTransition><DiseaseDetectionPage /></PageTransition></ProtectedRoute>} />
        <Route path="/crop-recommendation" element={<ProtectedRoute><PageTransition><CropRecommendationPage /></PageTransition></ProtectedRoute>} />
        <Route path="/fertilizer-recommendation" element={<ProtectedRoute><PageTransition><FertilizerRecommendationPage /></PageTransition></ProtectedRoute>} />
        <Route path="/irrigation-planner" element={<ProtectedRoute><PageTransition><IrrigationPlannerPage /></PageTransition></ProtectedRoute>} />
        <Route path="/assistant" element={<ProtectedRoute><PageTransition><AssistantPage /></PageTransition></ProtectedRoute>} />
        <Route path="/knowledge-base" element={<ProtectedRoute><PageTransition><KnowledgeBasePage /></PageTransition></ProtectedRoute>} />

        {/* Advanced Ecosystem Routes */}
        <Route path="/multi-agent" element={<ProtectedRoute><PageTransition><MultiAgentPage /></PageTransition></ProtectedRoute>} />
        <Route path="/yield-prediction" element={<ProtectedRoute><PageTransition><YieldPredictionPage /></PageTransition></ProtectedRoute>} />
        <Route path="/simulator" element={<ProtectedRoute><PageTransition><SimulatorPage /></PageTransition></ProtectedRoute>} />
        <Route path="/digital-twin" element={<ProtectedRoute><PageTransition><DigitalTwinPage /></PageTransition></ProtectedRoute>} />
        <Route path="/crop-calendar" element={<ProtectedRoute><PageTransition><CropCalendarPage /></PageTransition></ProtectedRoute>} />
        <Route path="/financial-planning" element={<ProtectedRoute><PageTransition><FinancialPlanningPage /></PageTransition></ProtectedRoute>} />
        <Route path="/knowledge-graph" element={<ProtectedRoute><PageTransition><KnowledgeGraphPage /></PageTransition></ProtectedRoute>} />
        <Route path="/disease-risk" element={<ProtectedRoute><PageTransition><DiseaseRiskPage /></PageTransition></ProtectedRoute>} />
        <Route path="/aerial-analysis" element={<ProtectedRoute><PageTransition><AerialAnalysisPage /></PageTransition></ProtectedRoute>} />
        <Route path="/analytics" element={<ProtectedRoute><PageTransition><AnalyticsDashboardPage /></PageTransition></ProtectedRoute>} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <PageTransition><DashboardPage /></PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/history"
          element={
            <ProtectedRoute>
              <PageTransition><AnalysisHistoryPage /></PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <PageTransition><ProfilePage /></PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute requireAdmin>
              <PageTransition><AdminDashboardPage /></PageTransition>
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <div className="flex min-h-screen flex-col">
              <Navbar />
              <main className="flex-1">
                <AnimatedRoutes />
              </main>
              <Footer />
            </div>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
