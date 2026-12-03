import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { OperationsProvider } from './context/OperationsContext';
import { OperationsLayout } from './components/OperationsLayout';
import { LoginPage } from './pages/LoginPage';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

const PlaceholderModule = ({ title }) => (
  <div className="bg-[#0E1729] border border-[#1E2D4A] rounded-xl p-6">
    <h1 className="text-lg font-bold text-white">{title}</h1>
    <p className="text-xs font-mono text-slate-400 mt-1">Module shell initialized — ready for view implementation.</p>
  </div>
);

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
              <Route index element={<PlaceholderModule title="AOCC Operations Dashboard" />} />
              <Route path="scheduler" element={<PlaceholderModule title="Flight Scheduling & Gantt Timeline" />} />
              <Route path="flights" element={<PlaceholderModule title="Flight Operations" />} />
              <Route path="conflicts" element={<PlaceholderModule title="Conflict Center" />} />
              <Route path="airports" element={<PlaceholderModule title="Airports Management" />} />
              <Route path="runways" element={<PlaceholderModule title="Runways Management" />} />
              <Route path="gates-stands" element={<PlaceholderModule title="Gates & Parking Stands" />} />
              <Route path="fleet" element={<PlaceholderModule title="Aircraft Fleet" />} />
              <Route path="turnarounds" element={<PlaceholderModule title="Turnaround Operations" />} />
              <Route path="maintenance" element={<PlaceholderModule title="Maintenance & Closures" />} />
              <Route path="capacity" element={<PlaceholderModule title="Airport Capacity Monitor" />} />
              <Route path="recommender" element={<PlaceholderModule title="Intelligent Resource Advisor" />} />
              <Route path="simulator" element={<PlaceholderModule title="What-If Disruption Simulator" />} />
              <Route path="network-map" element={<PlaceholderModule title="Network & Simulated Telemetry Map" />} />
              <Route path="analytics" element={<PlaceholderModule title="Reports & Analytics" />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </OperationsProvider>
    </AuthProvider>
  );
}