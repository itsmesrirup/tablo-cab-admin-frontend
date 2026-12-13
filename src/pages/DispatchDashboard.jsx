import React, { useState, useEffect } from 'react';
import { Container, Paper, Typography, Box, Button, Grid, CircularProgress, Chip, Divider, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, IconButton, FormControl, InputLabel, Select, MenuItem } from '@mui/material';
import { useTranslation } from 'react-i18next'; // ✅ IMPORTED
import { toast } from 'react-hot-toast';
import LocalTaxiIcon from '@mui/icons-material/LocalTaxi';
import PhoneIcon from '@mui/icons-material/Phone';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import SaveIcon from '@mui/icons-material/Save';

export default function DispatchDashboard() {
    const { t } = useTranslation(); // ✅ INITIALIZED
    const [rides, setRides] = useState([]);
    const [drivers, setDrivers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [driverInputs, setDriverInputs] = useState({});

    const fetchRidesAndDrivers = async () => {
        try {
            // Fetch Rides & Drivers in parallel
            const [ridesRes, driversRes] = await Promise.all([
                fetch(`${import.meta.env.VITE_API_BASE_URL}/api/rides/company/all`),
                fetch(`${import.meta.env.VITE_API_BASE_URL}/api/drivers/company/1`) // Replace 1 with dynamic company ID later if needed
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

            if (driversRes.ok) {
                const driverData = await driversRes.json();
                setDrivers(driverData);
            }

        } catch (err) {
            toast.error(t('failedToLoad') || "Failed to load bookings.");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchRidesAndDrivers();
        const interval = setInterval(fetchRidesAndDrivers, 10000);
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
                toast.success("Booking status updated!");
                fetchRidesAndDrivers();
            }
        } catch (err) {
            toast.error("Failed to update status.");
        }
    };

    const handleSaveDriver = async (rideId) => {
        const driverName = driverInputs[rideId];
        try {
            const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/rides/${rideId}/driver`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ assignedDriverName: driverName })
            });
            if (res.ok) {
                toast.success("Driver assigned!");
                fetchRidesAndDrivers();
            }
        } catch (err) {
            toast.error("Failed to assign driver.");
        }
    };

    const sendWhatsAppToDriver = (ride) => {
        const timeStr = ride.scheduledPickupTime ? new Date(ride.scheduledPickupTime).toLocaleString() : 'ASAP';
        const message = `🚖 *NOUVELLE COURSE À ASSIGNER*%0A` +
                        `👤 Passager: ${ride.customer?.name} (${ride.customer?.phone})%0A` +
                        `📍 Départ: ${ride.pickupAddress}%0A` +
                        `🏁 Arrivée: ${ride.dropoffAddress}%0A` +
                        `⏰ Heure: ${timeStr}%0A` +
                        `💶 Tarif: €${ride.totalPrice?.toFixed(2)}`;
        
        window.open(`https://wa.me/?text=${message}`, '_blank');
    };

    if (isLoading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 10 }}><CircularProgress /></Box>;

    return (
        <Container maxWidth="lg" sx={{ mt: 4, mb: 8 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 4 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <LocalTaxiIcon color="primary" fontSize="large" />
                    {/* ✅ TRANSLATED */}
                    <Typography variant="h4" fontWeight="bold">{t('dispatchBoard')}</Typography>
                </Box>
                <Button variant="outlined" onClick={fetchRidesAndDrivers}>{t('refresh')}</Button>
            </Box>

            <Paper sx={{ p: 3, borderRadius: 3 }}>
                {/* ✅ TRANSLATED */}
                <Typography variant="h6" gutterBottom>{t('upcomingBookings')}</Typography>
                
                {rides.length === 0 ? (
                    <Typography color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>{t('noBookings')}</Typography>
                ) : (
                    <TableContainer>
                        <Table>
                            <TableHead>
                                <TableRow sx={{ bgcolor: '#f5f5f5' }}>
                                    <TableCell sx={{ whiteSpace: 'nowrap' }}><strong>{t('refNum')}</strong></TableCell>
                                    <TableCell sx={{ whiteSpace: 'nowrap' }}><strong>{t('passenger')}</strong></TableCell>
                                    <TableCell sx={{ whiteSpace: 'nowrap' }}><strong>{t('pickupTime')}</strong></TableCell>
                                    <TableCell sx={{ whiteSpace: 'nowrap' }}><strong>{t('route')}</strong></TableCell>
                                    <TableCell sx={{ whiteSpace: 'nowrap' }}><strong>{t('assignDriver')}</strong></TableCell>
                                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}><strong>{t('fare')}</strong></TableCell>
                                    <TableCell align="center" sx={{ whiteSpace: 'nowrap' }}><strong>{t('status')}</strong></TableCell>
                                    <TableCell align="center" sx={{ whiteSpace: 'nowrap' }}><strong>{t('actions')}</strong></TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {rides.map(ride => (
                                    <TableRow key={ride.id} hover>
                                        <TableCell>#{ride.id}</TableCell>
                                        <TableCell>
                                            <Typography variant="body2" fontWeight="bold">{ride.customer?.name}</Typography>
                                            <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                                <PhoneIcon fontSize="inherit" /> {ride.customer?.phone}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                                                {ride.scheduledPickupTime 
                                                    ? new Date(ride.scheduledPickupTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) 
                                                    : 'ASAP'}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="body2" noWrap sx={{ maxWidth: 180 }} title={ride.pickupAddress}>📍 {ride.pickupAddress}</Typography>
                                            <Typography variant="body2" noWrap sx={{ maxWidth: 180, color: 'text.secondary' }} title={ride.dropoffAddress}>🏁 {ride.dropoffAddress}</Typography>
                                        </TableCell>
                                        
                                        {/* DRIVER DROPDOWN & WHATSAPP */}
                                        <TableCell>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                <FormControl size="small" sx={{ width: 140 }}>
                                                    <InputLabel>{t('assignDriver')}</InputLabel>
                                                    <Select
                                                        value={driverInputs[ride.id] || ''}
                                                        label={t('assignDriver')}
                                                        onChange={(e) => setDriverInputs({ ...driverInputs, [ride.id]: e.target.value })}
                                                    >
                                                        <MenuItem value=""><em>Unassigned</em></MenuItem>
                                                        {drivers.map(d => (
                                                            <MenuItem key={d.id} value={d.name}>{d.name} ({d.phoneNumber})</MenuItem>
                                                        ))}
                                                    </Select>
                                                </FormControl>
                                                <IconButton size="small" color="primary" onClick={() => handleSaveDriver(ride.id)} title="Save Driver">
                                                    <SaveIcon fontSize="small" />
                                                </IconButton>
                                                <IconButton size="small" color="success" onClick={() => sendWhatsAppToDriver(ride)} title="Send via WhatsApp">
                                                    <WhatsAppIcon fontSize="small" />
                                                </IconButton>
                                            </Box>
                                        </TableCell>

                                        <TableCell align="right" sx={{ fontWeight: 'bold' }}>€{ride.totalPrice?.toFixed(2)}</TableCell>
                                        <TableCell align="center">
                                            <Chip 
                                                label={ride.status} 
                                                color={ride.status === 'COMPLETED' ? 'success' : ride.status === 'CANCELLED' ? 'error' : 'warning'} 
                                                size="small" 
                                                sx={{ fontWeight: 'bold' }}
                                            />
                                        </TableCell>
                                        <TableCell align="center">
                                            <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1 }}>
                                                {ride.status !== 'COMPLETED' && ride.status !== 'CANCELLED' && (
                                                    <>
                                                        {/* ✅ TRANSLATED BUTTONS */}
                                                        <Button size="small" variant="contained" color="success" onClick={() => handleUpdateStatus(ride.id, 'COMPLETED')}>
                                                            {t('complete')}
                                                        </Button>
                                                        <Button size="small" variant="outlined" color="error" onClick={() => handleUpdateStatus(ride.id, 'CANCELLED')}>
                                                            {t('cancel')}
                                                        </Button>
                                                    </>
                                                )}
                                            </Box>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>
                )}
            </Paper>
        </Container>
    );
}