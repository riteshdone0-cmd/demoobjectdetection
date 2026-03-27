import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Navbar } from './components/Navbar'
import { Footer } from './components/Footer'
import { Loader } from './components/Loader'
import { Home } from './pages/Home'
import { FarmListing } from './pages/FarmListing'
import { FarmDetail } from './pages/FarmDetail'
import { DealerListing } from './pages/DealerListing'
import { DealerDetail } from './pages/DealerDetail'
import { Community } from './pages/Community'
import { CommunityDetail } from './pages/CommunityDetail'
import { DiseaseAlerts } from './pages/DiseaseAlerts'
import { DiseaseAlertDetail } from './pages/DiseaseAlertDetail'
import { Training } from './pages/Training'
import { TrainingDetail } from './pages/TrainingDetail'
import { Ecommerce } from './pages/Ecommerce'
import { ProductDetail } from './pages/ProductDetail'
import { Dashboard } from './pages/Dashboard'
import { Chatbot } from './pages/Chatbot'
import { Admin } from './pages/Admin'
import { MultiAngleAnalysis } from './pages/MultiAngleAnalysis'
import { LanguageProvider } from './contexts/LanguageContext'
import { AuthProvider } from './contexts/AuthContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import { FarmerAuth } from './pages/FarmerAuth'

function Layout() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/home" element={<Home />} />
          <Route path="/farm-listing" element={<FarmListing />} />
          <Route path="/farm-listing/:id" element={<FarmDetail />} />
          <Route path="/dealers" element={<DealerListing />} />
          <Route path="/dealers/:id" element={<DealerDetail />} />
          <Route path="/community" element={<Community />} />
          <Route path="/community/:id" element={<CommunityDetail />} />
          <Route path="/disease-alerts" element={<DiseaseAlerts />} />
          <Route path="/disease-alerts/:id" element={<DiseaseAlertDetail />} />
          <Route path="/training" element={<Training />} />
          <Route path="/training/:id" element={<TrainingDetail />} />
          <Route path="/ecommerce" element={<Ecommerce />} />
          <Route path="/ecommerce/:id" element={<ProductDetail />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/multi-angle-analysis"
            element={
              <ProtectedRoute>
                <MultiAngleAnalysis />
              </ProtectedRoute>
            }
          />
          <Route path="/farmer-auth" element={<FarmerAuth />} />
          <Route
            path="/chatbot"
            element={
              <ProtectedRoute>
                <Chatbot />
              </ProtectedRoute>
            }
          />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Loader />} />
            <Route path="*" element={<Layout />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  )
}
