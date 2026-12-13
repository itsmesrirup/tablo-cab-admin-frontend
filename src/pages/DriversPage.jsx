import React, { useState, useEffect } from 'react';
import { Container, Paper, Typography, Box, TextField, Button, Grid, List, ListItem, ListItemText, IconButton, CircularProgress } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import DeleteIcon from '@mui/icons-material/Delete';
import PhoneIcon from '@mui/icons-material/Phone';

export default function DriversPage() {
    const { t } = useTranslation();
    const [drivers, setDrivers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [formData, setFormData] = useState({ name: '', phoneNumber: '' });
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Hardcoded to Company ID 1 for MVP testing. In production, derive from logged-in admin user's company ID.
    const companyId = 1; 

    const fetchDrivers = async () => {
        try {
            const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/drivers/company/${companyId}`);
            if (res.ok) {
                const data = await res.json();
                setDrivers(data);
            }
        } catch (err) {
            toast.error("Failed to load drivers.");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => { fetchDrivers(); }, []);

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleAddDriver = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            const payload = {
                name: formData.name,
                phoneNumber: formData.phoneNumber,
                companyId: companyId
            };

            const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/drivers`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!res.ok) throw new Error("Failed to add driver");
            
            toast.success("Driver added successfully!");
            setFormData({ name: '', phoneNumber: '' });
            fetchDrivers();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeleteDriver = async (id) => {
        if (!window.confirm("Are you sure you want to remove this driver?")) return;
        try {
            const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/drivers/${id}`, {
                method: 'DELETE'
            });
            if (res.ok) {
                toast.success("Driver removed.");
                fetchDrivers();
            }
        } catch (err) {
            toast.error("Failed to remove driver.");
        }
    };

    if (isLoading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 10 }}><CircularProgress /></Box>;

    return (
        <Container maxWidth="md" sx={{ mt: 4, mb: 8 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 4 }}>
                <PersonAddIcon color="primary" fontSize="large" />
                <Typography variant="h4" fontWeight="bold">Driver Management</Typography>
            </Box>

            {/* Add Driver Form */}
            <Paper component="form" onSubmit={handleAddDriver} sx={{ p: 4, mb: 6, borderRadius: 3 }}>
                <Typography variant="h6" gutterBottom>Add New Driver</Typography>
                <Grid container spacing={2} sx={{ mt: 1 }}>
                    <Grid item="true" xs={12} sm={5}>
                        <TextField 
                            label="Driver Name" name="name" 
                            value={formData.name} onChange={handleInputChange} 
                            required fullWidth 
                            placeholder="Ex: Jean Dupont"
                        />
                    </Grid>
                    <Grid item="true" xs={12} sm={5}>
                        <TextField 
                            label="Phone Number" name="phoneNumber" type="tel"
                            value={formData.phoneNumber} onChange={handleInputChange} 
                            required fullWidth 
                            placeholder="Ex: 06 12 34 56 78"
                        />
                    </Grid>
                    <Grid item="true" xs={12} sm={2}>
                        <Button type="submit" variant="contained" fullWidth disabled={isSubmitting} sx={{ height: '100%' }}>
                            Add
                        </Button>
                    </Grid>
                </Grid>
            </Paper>

            {/* Drivers List */}
            <Paper sx={{ p: 3, borderRadius: 3 }}>
                <Typography variant="h6" gutterBottom>Active Drivers ({drivers.length})</Typography>
                {drivers.length === 0 ? (
                    <Typography color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>No drivers added yet.</Typography>
                ) : (
                    <List>
                        {drivers.map(driver => (
                            <ListItem key={driver.id} divider sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <ListItemText 
                                    primary={<Typography fontWeight="bold">{driver.name}</Typography>}
                                    secondary={<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: 'text.secondary' }}><PhoneIcon fontSize="inherit" /> {driver.phoneNumber}</Box>}
                                />
                                <IconButton color="error" onClick={() => handleDeleteDriver(driver.id)}>
                                    <DeleteIcon />
                                </IconButton>
                            </ListItem>
                        ))}
                    </List>
                )}
            </Paper>
        </Container>
    );
}