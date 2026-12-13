import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, Link as RouterLink } from 'react-router-dom';
import { Box, Container, Typography, Button, CircularProgress } from '@mui/material';
import DispatchDashboard from './pages/DispatchDashboard';
import DriversPage from './pages/DriversPage';
import SuperAdminDashboard from './pages/SuperAdminDashboard';
import LoginPage from './components/LoginPage';
import LanguageSwitcher from './components/LanguageSwitcher';

function App() {
  const token = localStorage.getItem('authToken');
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (token) {
      fetch(`${import.meta.env.VITE_API_BASE_URL}/api/users/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(res => res.ok ? res.json() : null)
      .then(data => { setUser(data); setIsLoading(false); })
      .catch(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, [token]);

  const handleLogout = () => {
    localStorage.removeItem('authToken');
    window.location.href = '/login';
  };

  if (!token) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  if (isLoading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 10 }}><CircularProgress /></Box>;

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', backgroundColor: '#f4f6f8' }}>
      <Box component="header" sx={{ py: 2, px: 3, backgroundColor: '#111', color: '#fff' }}>
        <Container maxWidth="lg" sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6" fontWeight="bold" letterSpacing={1}>
            {isSuperAdmin ? 'TABLO CABS — SUPER ADMIN' : `TABLO CABS — ${user?.company?.name || 'ADMIN'}`}
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
            <Button color="inherit" component={RouterLink} to="/">Dispatch Board</Button>
            <Button color="inherit" component={RouterLink} to="/drivers">Drivers</Button>
            
            {/* ✅ ONLY SHOW SUPER ADMIN LINK IF USER IS SUPER ADMIN */}
            {isSuperAdmin && (
              <Button color="inherit" component={RouterLink} to="/super-admin">Super Admin</Button>
            )}

            <Button color="error" variant="contained" size="small" onClick={handleLogout}>Logout</Button>
            <Box sx={{ color: 'white' }}>
              <LanguageSwitcher />
            </Box>
          </Box>
        </Container>
      </Box>

      <Box component="main" sx={{ flexGrow: 1, py: 4 }}>
        <Routes>
          <Route path="/" element={<DispatchDashboard />} />
          <Route path="/drivers" element={<DriversPage />} />
          
          {/* ✅ PROTECT SUPER ADMIN ROUTE ON FRONTEND */}
          {isSuperAdmin && (
            <Route path="/super-admin" element={<SuperAdminDashboard />} />
          )}

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Box>
    </Box>
  );
}

export default App;