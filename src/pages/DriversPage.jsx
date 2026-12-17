import React, { useState, useEffect } from 'react';
import { Container, Paper, Typography, Box, TextField, Button, Grid, List, ListItem, ListItemText, IconButton, CircularProgress } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import PhoneIcon from '@mui/icons-material/Phone';

export default function DriversPage() {
    const { t } = useTranslation();
    const [drivers, setDrivers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [formData, setFormData] = useState({ name: '', phoneNumber: '' });
    const [editingDriverId, setEditingDriverId] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const companyId = 1; // MVP Company ID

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

    const handleSaveDriver = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);

        const url = editingDriverId 
            ? `${import.meta.env.VITE_API_BASE_URL}/api/drivers/${editingDriverId}`
            : `${import.meta.env.VITE_API_BASE_URL}/api/drivers`;
        
        const method = editingDriverId ? 'PUT' : 'POST';

        try {
            const payload = {
                name: formData.name,
                phoneNumber: formData.phoneNumber,
                companyId: companyId
            };

            const res = await fetch(url, {
                method: method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!res.ok) throw new Error("Failed to save driver");
            
            toast.success(editingDriverId ? "Driver updated successfully!" : "Driver added successfully!");
            setFormData({ name: '', phoneNumber: '' });
            setEditingDriverId(null);
            fetchDrivers();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleEditDriver = (driver) => {
        setEditingDriverId(driver.id);
        setFormData({ name: driver.name, phoneNumber: driver.phoneNumber });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleDeleteDriver = async (id, e) => {
        // Blur button to prevent aria-hidden focus trap warning
        if (e && e.currentTarget) e.currentTarget.blur();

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

            {/* Add / Edit Driver Form */}
            <Paper component="form" onSubmit={handleSaveDriver} sx={{ p: 4, mb: 6, borderRadius: 3 }}>
                <Typography variant="h6" gutterBottom>{editingDriverId ? "Edit Driver" : "Add New Driver"}</Typography>
                <Grid container spacing={2} sx={{ mt: 1 }}>
                    <Grid item="true" xs={12} sm={4}>
                        <TextField 
                            label="Driver Name" name="name" 
                            value={formData.name} onChange={handleInputChange} 
                            required fullWidth placeholder="Ex: Jean Dupont"
                        />
                    </Grid>
                    <Grid item="true" xs={12} sm={4}>
                        <TextField 
                            label="Phone Number" name="phoneNumber" type="tel"
                            value={formData.phoneNumber} onChange={handleInputChange} 
                            required fullWidth placeholder="Ex: 06 12 34 56 78"
                        />
                    </Grid>
                    <Grid item="true" xs={12} sm={4} sx={{ display: 'flex', gap: 1 }}>
                        <Button type="submit" variant="contained" fullWidth disabled={isSubmitting} sx={{ height: '100%' }}>
                            {editingDriverId ? "Update" : "Add"}
                        </Button>
                        {editingDriverId && (
                            <Button variant="outlined" color="inherit" onClick={() => { setEditingDriverId(null); setFormData({ name: '', phoneNumber: '' }); }}>
                                Cancel
                            </Button>
                        )}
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
                                {/* Replaced ListItemText with clean Box/Typography layout */}
                                <Box>
                                    <Typography fontWeight="bold">{driver.name}</Typography>
                                    <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: 'text.secondary', fontSize: '0.875rem', mt: 0.5 }}>
                                        <PhoneIcon fontSize="inherit" /> {driver.phoneNumber}
                                    </Box>
                                </Box>

                                <Box>
                                    <IconButton color="primary" onClick={() => handleEditDriver(driver)}>
                                        <EditIcon />
                                    </IconButton>
                                    <IconButton color="error" onClick={(e) => handleDeleteDriver(driver.id, e)}>
                                        <DeleteIcon />
                                    </IconButton>
                                </Box>
                            </ListItem>
                        ))}
                    </List>
                )}
            </Paper>
        </Container>
    );
}