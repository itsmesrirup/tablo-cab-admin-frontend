import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, Link as RouterLink } from 'react-router-dom';
import { Box, Container, Typography, Button, CircularProgress, IconButton, Drawer, List, ListItem, ListItemButton, ListItemText } from '@mui/material';
import { useTranslation } from 'react-i18next';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import DispatchDashboard from './pages/DispatchDashboard';
import SuperAdminDashboard from './pages/SuperAdminDashboard';
import DriversPage from './pages/DriversPage';
import LoginPage from './components/LoginPage';

function App() {
  const { t, i18n } = useTranslation();
  const token = localStorage.getItem('authToken');
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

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

  const changeLanguage = (lng) => i18n.changeLanguage(lng);
  const handleDrawerToggle = () => setMobileOpen(!mobileOpen);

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
      
      {/* Professional Responsive Header */}
      <Box component="header" sx={{ py: 2, px: { xs: 2, md: 4 }, backgroundColor: '#111', color: '#fff', boxShadow: 3 }}>
        <Container maxWidth="lg" sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          
          <Typography variant="subtitle1" fontWeight="bold" letterSpacing={0.5} noWrap>
            {isSuperAdmin ? 'TABLO CABS — SUPER ADMIN' : `TABLO CABS — ${user?.company?.name || 'ADMIN'}`}
          </Typography>
          
          {/* Desktop Nav */}
          <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: 2, alignItems: 'center' }}>
            <Button color="inherit" component={RouterLink} to="/">{t('dispatchBoard')}</Button>
            <Button color="inherit" component={RouterLink} to="/drivers">{t('drivers', { defaultValue: 'Drivers' })}</Button>
            
            {isSuperAdmin && (
              <Button color="inherit" component={RouterLink} to="/super-admin">{t('superAdmin')}</Button>
            )}

            <Box sx={{ display: 'flex', gap: 0.5, ml: 1, borderLeft: '1px solid #444', pl: 2 }}>
              <Button size="small" variant={i18n.language === 'fr' ? 'contained' : 'outlined'} onClick={() => changeLanguage('fr')} sx={{ minWidth: '32px', color: 'white', borderColor: '#555' }}>FR</Button>
              <Button size="small" variant={i18n.language === 'en' ? 'contained' : 'outlined'} onClick={() => changeLanguage('en')} sx={{ minWidth: '32px', color: 'white', borderColor: '#555' }}>EN</Button>
              <Button size="small" variant={i18n.language === 'de' ? 'contained' : 'outlined'} onClick={() => changeLanguage('de')} sx={{ minWidth: '32px', color: 'white', borderColor: '#555' }}>DE</Button>
            </Box>

            <Button color="error" variant="contained" size="small" onClick={handleLogout}>{t('logout')}</Button>
          </Box>

          {/* Mobile Menu Button */}
          <IconButton color="inherit" onClick={handleDrawerToggle} sx={{ display: { md: 'none' } }}>
            <MenuIcon />
          </IconButton>
        </Container>
      </Box>

      {/* Mobile Drawer */}
      <Drawer anchor="right" open={mobileOpen} onClose={handleDrawerToggle} sx={{ '& .MuiDrawer-paper': { width: 260 } }}>
        <Box sx={{ p: 2, display: 'flex', justifyContent: 'flex-end' }}>
          <IconButton onClick={handleDrawerToggle}><CloseIcon /></IconButton>
        </Box>
        <List>
          <ListItem disablePadding><ListItemButton component={RouterLink} to="/" onClick={handleDrawerToggle}><ListItemText primary={t('dispatchBoard')} /></ListItemButton></ListItem>
          <ListItem disablePadding><ListItemButton component={RouterLink} to="/drivers" onClick={handleDrawerToggle}><ListItemText primary="Drivers" /></ListItemButton></ListItem>
          {isSuperAdmin && (
            <ListItem disablePadding><ListItemButton component={RouterLink} to="/super-admin" onClick={handleDrawerToggle}><ListItemText primary={t('superAdmin')} /></ListItemButton></ListItem>
          )}
          <ListItem sx={{ justifyContent: 'center', gap: 1, my: 2 }}>
            <Button variant={i18n.language === 'fr' ? 'contained' : 'outlined'} onClick={() => changeLanguage('fr')}>FR</Button>
            <Button variant={i18n.language === 'en' ? 'contained' : 'outlined'} onClick={() => changeLanguage('en')}>EN</Button>
            <Button variant={i18n.language === 'de' ? 'contained' : 'outlined'} onClick={() => changeLanguage('de')}>DE</Button>
          </ListItem>
          <ListItem sx={{ px: 2 }}>
            <Button color="error" variant="contained" fullWidth onClick={handleLogout}>{t('logout')}</Button>
          </ListItem>
        </List>
      </Drawer>

      {/* Main Content */}
      <Box component="main" sx={{ flexGrow: 1, py: 4, px: { xs: 2, md: 4 } }}>
        <Routes>
          <Route path="/" element={<DispatchDashboard />} />
          <Route path="/drivers" element={<DriversPage />} />
          {isSuperAdmin && <Route path="/super-admin" element={<SuperAdminDashboard />} />}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Box>
    </Box>
  );
}

export default App;