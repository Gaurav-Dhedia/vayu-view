import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { OperationsProvider } from './context/OperationsContext';
import { OperationsLayout } from './components/OperationsLayout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { SchedulerPage } from './pages/SchedulerPage';
import { FlightsPage } from './pages/FlightsPage';
import { ConflictCenterPage } from './pages/ConflictCenterPage';
import { AirportsPage } from './pages/AirportsPage';
import { RunwaysPage } from './pages/RunwaysPage';
import { GatesStandsPage } from './pages/GatesStandsPage';
import { FleetPage } from './pages/FleetPage';
import { TurnaroundsPage } from './pages/TurnaroundsPage';
import { MaintenancePage } from './pages/MaintenancePage';
import { CapacityPage } from './pages/CapacityPage';
import { RecommenderPage } from './pages/RecommenderPage';
import { SimulatorPage } from './pages/SimulatorPage';
import { NetworkMapPage } from './pages/NetworkMapPage';
import { AnalyticsPage } from './pages/AnalyticsPage';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

export default function App() {
  return (
    <AuthProvider>
      <OperationsProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <OperationsLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="scheduler" element={<SchedulerPage />} />
              <Route path="flights" element={<FlightsPage />} />
              <Route path="conflicts" element={<ConflictCenterPage />} />
              <Route path="airports" element={<AirportsPage />} />
              <Route path="runways" element={<RunwaysPage />} />
              <Route path="gates-stands" element={<GatesStandsPage />} />
              <Route path="fleet" element={<FleetPage />} />
              <Route path="turnarounds" element={<TurnaroundsPage />} />
              <Route path="maintenance" element={<MaintenancePage />} />
              <Route path="capacity" element={<CapacityPage />} />
              <Route path="recommender" element={<RecommenderPage />} />
              <Route path="simulator" element={<SimulatorPage />} />
              <Route path="network-map" element={<NetworkMapPage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </OperationsProvider>
    </AuthProvider>
  );
}