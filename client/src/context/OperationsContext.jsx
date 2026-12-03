import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/client';
import { socket } from '../api/socket';
import { useAuth } from './AuthContext';

const OperationsContext = createContext(null);

export const OperationsProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [airports, setAirports] = useState([]);
  const [selectedAirportId, setSelectedAirportId] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [openConflictsCount, setOpenConflictsCount] = useState(0);
  const [liveBanner, setLiveBanner] = useState(null);

  const refreshGlobalState = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const [airportsRes, notifRes, conflictsRes] = await Promise.all([
        api.get('/airports'),
        api.get('/operations/notifications'),
        api.get('/operations/conflicts?status=OPEN'),
      ]);
      setAirports(airportsRes.data.data || []);
      setNotifications(notifRes.data.data || []);
      setOpenConflictsCount((conflictsRes.data.data || []).length);
    } catch (err) {
      console.error('Failed to sync AOCC global state:', err.message);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshGlobalState();
  }, [refreshGlobalState]);

  useEffect(() => {
    if (!isAuthenticated) return;

    const handleLiveEvent = (label) => () => {
      setLiveBanner({ message: label, timestamp: new Date().toISOString() });
      refreshGlobalState();
    };

    const onConflict = handleLiveEvent('New operational resource conflict detected');
    const onFlightScheduled = handleLiveEvent('Flight schedule updated');
    const onFlightDelayed = handleLiveEvent('Flight delay alert recorded');
    const onMaintenance = handleLiveEvent('Maintenance/closure window updated');

    socket.on('conflict:detected', onConflict);
    socket.on('flight:scheduled', onFlightScheduled);
    socket.on('flight:delayed', onFlightDelayed);
    socket.on('maintenance:scheduled', onMaintenance);

    return () => {
      socket.off('conflict:detected', onConflict);
      socket.off('flight:scheduled', onFlightScheduled);
      socket.off('flight:delayed', onFlightDelayed);
      socket.off('maintenance:scheduled', onMaintenance);
    };
  }, [isAuthenticated, refreshGlobalState]);

  return (
    <OperationsContext.Provider
      value={{
        airports,
        selectedAirportId,
        setSelectedAirportId,
        notifications,
        openConflictsCount,
        liveBanner,
        setLiveBanner,
        refreshGlobalState,
      }}
    >
      {children}
    </OperationsContext.Provider>
  );
};

export const useOperations = () => useContext(OperationsContext);