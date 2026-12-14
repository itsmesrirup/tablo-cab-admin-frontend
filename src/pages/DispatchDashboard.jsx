import React, { useState, useEffect } from 'react';
import { Container, Paper, Typography, Box, Button, Grid, CircularProgress, Chip, Divider, TextField, IconButton, FormControl, InputLabel, Select, MenuItem, Card, CardContent } from '@mui/material';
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
    const [isLoading, setIsLoading] = useState(true);
    const [driverInputs, setDriverInputs] = useState({});

    const fetchRidesAndDrivers = async () => {
        try {
            const [ridesRes, driversRes] = await Promise.all([
                fetch(`${import.meta.env.VITE_API_BASE_URL}/api/rides/company/all`),
                fetch(`${import.meta.env.VITE_API_BASE_URL}/api/drivers/company/1`)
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
            toast.error(t('failedToLoad'));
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
                toast.success(t('statusUpdated'));
                fetchRidesAndDrivers();
            }
        } catch (err) {
            toast.error(t('failedToUpdate'));
        }
    };

    const handleSaveDriver = async (rideId) => {
        const driverName = driverInputs[rideId];
        try {
            // 1. Save the driver name
            await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/rides/${rideId}/driver`, {
                method: 'PATCH',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('authToken')}`
                },
                body: JSON.stringify({ assignedDriverName: driverName })
            });

            // 2. Automatically update status to ACCEPTED if a driver was assigned
            if (driverName) {
                await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/rides/${rideId}/status`, {
                    method: 'PATCH',
                    headers: { 
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
                    },
                    body: JSON.stringify({ status: 'ACCEPTED_BY_DRIVER' })
                });
            }

            toast.success(t('driverAssignedSuccess'));
            fetchRidesAndDrivers();
        } catch (err) {
            toast.error(t('failedToUpdate'));
        }
    };

    const sendWhatsAppToDriver = (ride) => {
        const timeStr = ride.scheduledPickupTime ? new Date(ride.scheduledPickupTime).toLocaleString() : 'ASAP';
        const message = `🚖 *NOUVELLE COURSE*%0A` +
                        `👤 ${ride.customer?.name} (${ride.customer?.phone})%0A` +
                        `📍 ${ride.pickupAddress}%0A` +
                        `🏁 ${ride.dropoffAddress}%0A` +
                        `⏰ ${timeStr}%0A` +
                        `💶 €${ride.totalPrice?.toFixed(2)}`;
        window.open(`https://wa.me/?text=${message}`, '_blank');
    };

    if (isLoading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 10 }}><CircularProgress /></Box>;

    return (
        <Container maxWidth="lg" sx={{ mt: 2, mb: 8 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <LocalTaxiIcon color="primary" fontSize="large" />
                    <Typography variant="h5" fontWeight="bold">{t('dispatchBoard')}</Typography>
                </Box>
                <Button variant="outlined" size="small" onClick={fetchRidesAndDrivers}>{t('refresh')}</Button>
            </Box>

            <Typography variant="h6" gutterBottom color="text.secondary">{t('upcomingBookings')}</Typography>

            {rides.length === 0 ? (
                <Paper sx={{ p: 4, textAlign: 'center', color: 'text.secondary', borderRadius: 3 }}>
                    <Typography>{t('noBookings')}</Typography>
                </Paper>
            ) : (
                <Grid container spacing={3}>
                    {rides.map(ride => (
                        <Grid item="true" xs={12} md={6} lg={4} key={ride.id}>
                            <Card elevation={2} sx={{ height: '100%', display: 'flex', flexDirection: 'column', borderRadius: 3, borderLeft: '5px solid #1976d2' }}>
                                <CardContent sx={{ flexGrow: 1, p: 3 }}>
                                    
                                    {/* Top Row: Ref & Status */}
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                                        <Typography variant="h6" fontWeight="bold">#{ride.id}</Typography>
                                        <Chip 
                                            label={t(`rideStatus.${ride.status}`, { defaultValue: ride.status })} 
                                            color={ride.status === 'COMPLETED' || ride.status === 'CONFIRMED' ? 'success' : ride.status === 'CANCELLED' ? 'error' : 'warning'}
                                            size="small" 
                                            sx={{ fontWeight: 'bold' }}
                                        />
                                    </Box>

                                    {/* Time Badge */}
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, color: 'primary.main', bgcolor: 'action.hover', p: 1, borderRadius: 1 }}>
                                        <AccessTimeIcon fontSize="small" />
                                        <Typography variant="body2" fontWeight="bold">
                                            {ride.scheduledPickupTime 
                                                ? new Date(ride.scheduledPickupTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) 
                                                : t('asapLabel')}
                                        </Typography>
                                    </Box>

                                    {/* Passenger info */}
                                    <Typography variant="subtitle1" fontWeight="bold">{ride.customer?.name}</Typography>
                                    <Typography variant="body2" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 2 }}>
                                        <PhoneIcon fontSize="inherit" /> <a href={`tel:${ride.customer?.phone}`} style={{ color: 'inherit', textDecoration: 'none' }}>{ride.customer?.phone}</a>
                                    </Typography>

                                    <Divider sx={{ my: 1.5 }} />

                                    {/* Route */}
                                    <Box sx={{ mb: 2 }}>
                                        <Typography variant="body2" sx={{ mb: 0.5 }}>📍 <strong>{t('pickupLabel')}:</strong> {ride.pickupAddress}</Typography>
                                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>🏁 <strong>{t('dropoffLabel')}:</strong> {ride.dropoffAddress}</Typography>
                                    </Box>

                                    <Divider sx={{ my: 1.5 }} />

                                    {/* Driver Assignment & WhatsApp */}
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                                        <FormControl size="small" fullWidth>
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
                                        <IconButton color="primary" onClick={() => handleSaveDriver(ride.id)} title="Save Driver">
                                            <SaveIcon />
                                        </IconButton>
                                        <IconButton color="success" onClick={() => sendWhatsAppToDriver(ride)} title="Send via WhatsApp">
                                            <WhatsAppIcon />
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