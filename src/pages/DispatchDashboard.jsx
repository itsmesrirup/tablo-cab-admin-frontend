import React, { useState, useEffect } from 'react';
import { Container, Paper, Typography, Box, Button, Grid, CircularProgress, Chip, Divider, TextField, IconButton, FormControl, InputLabel, Select, MenuItem, Card, CardContent, Tabs, Tab } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import LocalTaxiIcon from '@mui/icons-material/LocalTaxi';
import PhoneIcon from '@mui/icons-material/Phone';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import SaveIcon from '@mui/icons-material/Save';
import AccessTimeIcon from '@mui/icons-material/AccessTime';

export default function DispatchDashboard() {
    const { t } = useTranslation();
    const [rides, setRides] = useState([]);
    const [drivers, setDrivers] = useState([]);
    const [companies, setCompanies] = useState([]); // For Super Admin filter
    const [selectedCompanyFilter, setSelectedCompanyFilter] = useState('ALL');
    const [tabValue, setTabValue] = useState(0); // 0: All, 1: Pending, 2: Confirmed, 3: Completed
    const [isLoading, setIsLoading] = useState(true);
    const [driverInputs, setDriverInputs] = useState({});
    const [userRole, setUserRole] = useState(null);

    const fetchData = async () => {
        try {
            // 1. Fetch User Profile to check role
            const userRes = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/users/me`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` }
            });
            if (userRes.ok) {
                const userData = await userRes.json();
                setUserRole(userData.role);
            }

            // 2. Fetch Rides, Drivers, and Companies in parallel
            const [ridesRes, driversRes, compsRes] = await Promise.all([
                fetch(`${import.meta.env.VITE_API_BASE_URL}/api/rides/company/all`),
                fetch(`${import.meta.env.VITE_API_BASE_URL}/api/drivers/company/1`),
                fetch(`${import.meta.env.VITE_API_BASE_URL}/api/public/companies/all`)
            ]);

            if (ridesRes.ok) {
                const data = await ridesRes.json();
                data.sort((a, b) => {
                    if (!a.scheduledPickupTime) return -1;
                    if (!b.scheduledPickupTime) return 1;
                    return new Date(a.scheduledPickupTime) - new Date(b.scheduledPickupTime);
                });
                setRides(data);
                
                const initialDrivers = {};
                data.forEach(r => { initialDrivers[r.id] = r.assignedDriverName || ''; });
                setDriverInputs(initialDrivers);
            }

            if (driversRes.ok) setDrivers(await driversRes.json());
            if (compsRes.ok) setCompanies(await compsRes.json());

        } catch (err) {
            toast.error(t('failedToLoad'));
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 10000);
        return () => clearInterval(interval);
    }, []);

    const handleUpdateStatus = async (rideId, newStatus) => {
        try {
            const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/rides/${rideId}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus })
            });
            if (res.ok) {
                toast.success(t('statusUpdated'));
                fetchData();
            }
        } catch (err) {
            toast.error(t('failedToUpdate'));
        }
    };

    const handleSaveDriver = async (rideId) => {
        const driverName = driverInputs[rideId];
        try {
            const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/rides/${rideId}/driver`, {
                method: 'PATCH',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('authToken')}`
                },
                body: JSON.stringify({ assignedDriverName: driverName })
            });
            if (res.ok) {
                toast.success(t('driverAssignedSuccess'));
                fetchData();
            }
        } catch (err) {
            toast.error(t('failedToUpdate'));
        }
    };

    // --- FILTER LOGIC ---
    const filteredRides = rides.filter(ride => {
        // 1. Company Filter (Super Admin only)
        if (selectedCompanyFilter !== 'ALL' && ride.company?.id !== Number(selectedCompanyFilter)) {
            return false;
        }
        // 2. Tab Status Filter
        if (tabValue === 1) return ride.status === 'PENDING_ASSIGNMENT'; // Pending
        // ✅ COMBINE 'CONFIRMED' AND 'ACCEPTED_BY_DRIVER' INTO THE CONFIRMED TAB
        if (tabValue === 2) return ride.status === 'CONFIRMED' || ride.status === 'ACCEPTED_BY_DRIVER';
        if (tabValue === 3) return ride.status === 'COMPLETED' || ride.status === 'CANCELLED'; // History
        return true; // Tab 0: All
    });

    // ✅ PROPERLY ENCODED WHATSAPP DISPATCH
    const sendWhatsAppToDriver = (ride) => {
        const timeStr = ride.scheduledPickupTime 
            ? new Date(ride.scheduledPickupTime).toLocaleString() 
            : 'ASAP';
            
        const text = `🚖 *NOUVELLE COURSE*%0A` +
                     `👤 Passager: ${ride.customer?.name} (${ride.customer?.phone})%0A` +
                     `📍 Départ: ${ride.pickupAddress}%0A` +
                     `🏁 Arrivée: ${ride.dropoffAddress}%0A` +
                     `⏰ Heure: ${timeStr}%0A` +
                     `💶 Tarif: €${ride.totalPrice?.toFixed(2)}`;
        
        // encodeURIComponent ensures special characters & emojis pass cleanly into WhatsApp
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    };

    // ✅ SMS FALLBACK (For drivers without WhatsApp)
    const sendSmsToDriver = (ride) => {
        const timeStr = ride.scheduledPickupTime 
            ? new Date(ride.scheduledPickupTime).toLocaleString() 
            : 'ASAP';
            
        const text = `Course Tablo Cabs - De: ${ride.pickupAddress} Vers: ${ride.dropoffAddress} à ${timeStr}. Passager: ${ride.customer?.name} (${ride.customer?.phone})`;
        
        // Opens the native SMS app with body pre-filled
        window.open(`sms:?body=${encodeURIComponent(text)}`, '_self');
    };

    // ✅ DIRECT CALL FALLBACK (If you have the driver's phone number saved)
    const callDriver = (driverName, driversList) => {
        const driverObj = driversList.find(d => d.name === driverName);
        if (driverObj && driverObj.phoneNumber) {
            window.open(`tel:${driverObj.phoneNumber}`, '_self');
        } else {
            toast.error("Driver phone number not found in directory.");
        }
    };

    const countAll = rides.filter(r => selectedCompanyFilter === 'ALL' || r.company?.id === Number(selectedCompanyFilter)).length;
    const countPending = rides.filter(r => (selectedCompanyFilter === 'ALL' || r.company?.id === Number(selectedCompanyFilter)) && r.status === 'PENDING_ASSIGNMENT').length;
    const countConfirmed = rides.filter(r => (selectedCompanyFilter === 'ALL' || r.company?.id === Number(selectedCompanyFilter)) && (r.status === 'CONFIRMED' || r.status === 'ACCEPTED_BY_DRIVER')).length;
    const countHistory = rides.filter(r => (selectedCompanyFilter === 'ALL' || r.company?.id === Number(selectedCompanyFilter)) && (r.status === 'COMPLETED' || r.status === 'CANCELLED')).length;

    if (isLoading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 10 }}><CircularProgress /></Box>;

    return (
        <Container maxWidth="lg" sx={{ mt: 2, mb: 8 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <LocalTaxiIcon color="primary" fontSize="large" />
                    <Typography variant="h5" fontWeight="bold">{t('dispatchBoard')}</Typography>
                </Box>
                
                <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                    {/* SUPER ADMIN COMPANY FILTER */}
                    {userRole === 'SUPER_ADMIN' && (
                        <FormControl size="small" sx={{ minWidth: 180, bgcolor: 'white', borderRadius: 1 }}>
                            <InputLabel>Filter Company</InputLabel>
                            <Select
                                value={selectedCompanyFilter}
                                label="Filter Company"
                                onChange={(e) => setSelectedCompanyFilter(e.target.value)}
                            >
                                <MenuItem value="ALL">All Companies</MenuItem>
                                {companies.map(c => (
                                    <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    )}
                    <Button variant="outlined" size="small" onClick={fetchData}>{t('refresh')}</Button>
                </Box>
            </Box>

            {/* STATUS FILTER TABS */}
            <Paper sx={{ mb: 3, borderRadius: 2 }}>
                <Tabs 
                    value={tabValue} 
                    onChange={(e, val) => setTabValue(val)} 
                    variant="fullWidth"
                    textColor="primary"
                    indicatorColor="primary"
                >
                    <Tab label={`${t('tabAll')} (${countAll})`} />
                    <Tab label={`${t('tabPending')} (${countPending})`} />
                    <Tab label={`${t('tabConfirmed')} (${countConfirmed})`} />
                    <Tab label={`${t('tabHistory')} (${countHistory})`} />
                </Tabs>
            </Paper>

            {filteredRides.length === 0 ? (
                <Paper sx={{ p: 4, textAlign: 'center', color: 'text.secondary', borderRadius: 3 }}>
                    <Typography>{t('noBookings')}</Typography>
                </Paper>
            ) : (
                <Grid container spacing={3}>
                    {filteredRides.map(ride => (
                        <Grid item="true" xs={12} md={6} lg={4} key={ride.id}>
                            <Card elevation={2} sx={{ height: '100%', display: 'flex', flexDirection: 'column', borderRadius: 3, borderLeft: '5px solid #1976d2' }}>
                                <CardContent sx={{ flexGrow: 1, p: 3 }}>
                                    
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                                        <Box>
                                            <Typography variant="h6" fontWeight="bold">#{ride.id}</Typography>
                                            {/* Show company name on Super Admin view */}
                                            {userRole === 'SUPER_ADMIN' && ride.company && (
                                                <Typography variant="caption" color="primary.main" fontWeight="bold">
                                                    🏢 {ride.company.name}
                                                </Typography>
                                            )}
                                        </Box>
                                        <Chip 
                                            label={t(`rideStatus.${ride.status}`, { defaultValue: ride.status })} 
                                            color={ride.status === 'COMPLETED' || ride.status === 'CONFIRMED' ? 'success' : ride.status === 'CANCELLED' ? 'error' : 'warning'} 
                                            size="small" 
                                            sx={{ fontWeight: 'bold' }}
                                        />
                                    </Box>

                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, color: 'primary.main', bgcolor: 'action.hover', p: 1, borderRadius: 1 }}>
                                        <AccessTimeIcon fontSize="small" />
                                        <Typography variant="body2" fontWeight="bold">
                                            {ride.scheduledPickupTime 
                                                ? new Date(ride.scheduledPickupTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) 
                                                : 'ASAP (Immediate)'}
                                        </Typography>
                                    </Box>

                                    <Typography variant="subtitle1" fontWeight="bold">{ride.customer?.name || ride.customerName}</Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        <PhoneIcon fontSize="inherit" /> {ride.customer?.phone || ride.customerPhone}
                                    </Typography>

                                    <Divider sx={{ my: 1.5 }} />

                                    <Box sx={{ mb: 2 }}>
                                        <Typography variant="body2" sx={{ mb: 0.5 }}>📍 <strong>{t('pickupLabel')}:</strong> {ride.pickupAddress}</Typography>
                                        <Typography variant="body2" color="text.secondary">🏁 <strong>{t('dropoffLabel')}:</strong> {ride.dropoffAddress}</Typography>
                                    </Box>

                                    <Divider sx={{ my: 1.5 }} />

                                    {/* Driver Assignment & Communication Actions */}
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                                        <FormControl size="small" fullWidth>
                                            <InputLabel>{t('assignDriver')}</InputLabel>
                                            <Select
                                                value={driverInputs[ride.id] || ''}
                                                label={t('assignDriver')}
                                                onChange={async (e) => {
                                                    const newDriver = e.target.value;
                                                    // 1. Update local state immediately for snappy UI
                                                    setDriverInputs({ ...driverInputs, [ride.id]: newDriver });
                                                    
                                                    // 2. Automatically save to backend instantly
                                                    try {
                                                        await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/rides/${ride.id}/driver`, {
                                                            method: 'PATCH',
                                                            headers: { 
                                                                'Content-Type': 'application/json',
                                                                'Authorization': `Bearer ${localStorage.getItem('authToken')}`
                                                            },
                                                            body: JSON.stringify({ assignedDriverName: newDriver })
                                                        });
                                                        toast.success(t('driverAssignedSuccess'));
                                                        fetchData(); // Refresh data cleanly
                                                    } catch (err) {
                                                        toast.error(t('failedToUpdate'));
                                                    }
                                                }}
                                            >
                                                <MenuItem value=""><em>Unassigned</em></MenuItem>
                                                {drivers.map(d => (
                                                    <MenuItem key={d.id} value={d.name}>{d.name} ({d.phoneNumber})</MenuItem>
                                                ))}
                                            </Select>
                                        </FormControl>

                                        {/* WhatsApp Button */}
                                        <IconButton color="success" onClick={() => sendWhatsAppToDriver(ride)} title="Send via WhatsApp">
                                            <WhatsAppIcon />
                                        </IconButton>

                                        {/* SMS Button */}
                                        <IconButton color="info" onClick={() => sendSmsToDriver(ride)} title="Send via SMS">
                                            <PhoneIcon />
                                        </IconButton>
                                    </Box>

                                    {/* Fare & Actions */}
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 3, pt: 2, borderTop: '1px dashed #eee' }}>
                                        <Typography variant="h6" fontWeight="bold" color="primary.main">€{ride.totalPrice?.toFixed(2)}</Typography>
                                        <Box sx={{ display: 'flex', gap: 1 }}>
                                            {ride.status === 'PENDING_ASSIGNMENT' && (
                                                <>
                                                    <Button size="small" variant="contained" color="success" onClick={() => handleUpdateStatus(ride.id, 'CONFIRMED')}>
                                                        {t('accept', 'Accept')}
                                                    </Button>
                                                    <Button size="small" variant="outlined" color="error" onClick={() => handleUpdateStatus(ride.id, 'CANCELLED')}>
                                                        {t('reject', 'Reject')}
                                                    </Button>
                                                </>
                                            )}
                                            {ride.status === 'CONFIRMED' && (
                                                <Button size="small" variant="contained" color="success" onClick={() => handleUpdateStatus(ride.id, 'COMPLETED')}>
                                                    {t('complete')}
                                                </Button>
                                            )}
                                        </Box>
                                    </Box>

                                </CardContent>
                            </Card>
                        </Grid>
                    ))}
                </Grid>
            )}
        </Container>
    );
}