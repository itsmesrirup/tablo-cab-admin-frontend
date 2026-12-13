import React, { useState, useEffect } from 'react';
import { Container, Paper, Typography, Box, TextField, Button, Grid, List, ListItem, ListItemText, Chip, CircularProgress, Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';
import { toast } from 'react-hot-toast';
import BusinessIcon from '@mui/icons-material/Business';
import EditIcon from '@mui/icons-material/Edit';
import PersonAddIcon from '@mui/icons-material/PersonAdd';

const INITIAL_FORM_STATE = { name: '', email: '', phoneNumber: '', address: '', customDomain: '' };

export default function SuperAdminDashboard() {
    const [companies, setCompanies] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [formData, setFormData] = useState(INITIAL_FORM_STATE);
    const [editingCompanyId, setEditingCompanyId] = useState(null);

    // Modal State for Creating Admin Account
    const [adminModalOpen, setAdminModalOpen] = useState(false);
    const [selectedCompany, setSelectedCompany] = useState(null);
    const [adminForm, setAdminForm] = useState({ email: '', password: '' });

    const fetchCompanies = async () => {
        try {
            const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/public/companies/all`);
            if (res.ok) {
                const data = await res.json();
                setCompanies(data);
            }
        } catch (err) {
            toast.error("Failed to load companies.");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => { fetchCompanies(); }, []);

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSaveCompany = async (e) => {
        e.preventDefault();
        const url = editingCompanyId 
            ? `${import.meta.env.VITE_API_BASE_URL}/api/public/companies/${editingCompanyId}`
            : `${import.meta.env.VITE_API_BASE_URL}/api/public/companies`;
        
        const method = editingCompanyId ? 'PUT' : 'POST';

        try {
            const res = await fetch(url, {
                method: method,
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('authToken')}`
                },
                body: JSON.stringify(formData)
            });
            if (!res.ok) throw new Error("Failed to save company");
            
            toast.success(editingCompanyId ? "Company updated successfully!" : "Taxi company created successfully!");
            setFormData(INITIAL_FORM_STATE);
            setEditingCompanyId(null);
            fetchCompanies();
        } catch (err) {
            toast.error(err.message);
        }
    };

    const handleEditClick = (comp) => {
        setEditingCompanyId(comp.id);
        setFormData({
            name: comp.name || '',
            email: comp.email || '',
            phoneNumber: comp.phoneNumber || '',
            address: comp.address || '',
            customDomain: comp.customDomain || ''
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleOpenAdminModal = (comp) => {
        setSelectedCompany(comp);
        setAdminForm({ email: `${comp.slug}@admin.com`, password: 'Welcome123!' });
        setAdminModalOpen(true);
    };

    const handleCreateAdminSubmit = async (e) => {
        e.preventDefault();
        try {
            const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/admin/users/company-admin`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('authToken')}`
                },
                body: JSON.stringify({ 
                    email: adminForm.email, 
                    password: adminForm.password, 
                    companyId: selectedCompany.id 
                })
            });
            if (!res.ok) throw new Error("Failed to create admin account (Email might already be in use)");
            
            toast.success(`Admin account created for ${selectedCompany.name}!`);
            setAdminModalOpen(false);
        } catch (err) {
            toast.error(err.message);
        }
    };

    const handleToggleActive = async (id) => {
        try {
            const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/public/companies/${id}/toggle-active`, { method: 'PATCH' });
            if (res.ok) { toast.success("Company status updated!"); fetchCompanies(); }
        } catch (err) { toast.error("Failed to update status."); }
    };

    const handleTogglePricing = async (id) => {
        try {
            const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/public/companies/${id}/toggle-pricing`, { method: 'PATCH' });
            if (res.ok) { toast.success("Pricing visibility updated!"); fetchCompanies(); }
        } catch (err) { toast.error("Failed to update pricing visibility."); }
    };

    if (isLoading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 10 }}><CircularProgress /></Box>;

    return (
        <Container maxWidth="lg" sx={{ mt: 4, mb: 8 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 4 }}>
                <BusinessIcon color="primary" fontSize="large" />
                <Typography variant="h4" fontWeight="bold">Super Admin — Fleet Management</Typography>
            </Box>

            {/* Create / Edit Company Form */}
            <Paper component="form" onSubmit={handleSaveCompany} sx={{ p: 4, mb: 6, borderRadius: 3 }}>
                <Typography variant="h6" gutterBottom>{editingCompanyId ? "Edit Taxi Company" : "Register New Taxi Company / Fleet"}</Typography>
                <Grid container spacing={2} sx={{ mt: 1 }}>
                    <Grid xs={12} sm={6} md={3}><TextField label="Company Name" name="name" value={formData.name} onChange={handleInputChange} required fullWidth /></Grid>
                    <Grid xs={12} sm={6} md={3}><TextField label="Email" name="email" type="email" value={formData.email} onChange={handleInputChange} required fullWidth /></Grid>
                    <Grid xs={12} sm={6} md={2}><TextField label="Phone" name="phoneNumber" value={formData.phoneNumber} onChange={handleInputChange} required fullWidth /></Grid>
                    <Grid xs={12} sm={6} md={4}><TextField label="Address" name="address" value={formData.address} onChange={handleInputChange} required fullWidth /></Grid>
                    <Grid xs={12} sm={6} md={3}><TextField label="Custom Domain (Optional)" name="customDomain" value={formData.customDomain} onChange={handleInputChange} fullWidth placeholder="www.strasbourg-cabs.fr" /></Grid>
                    
                    <Grid xs={12} md={9} sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                        <Button type="submit" variant="contained" size="large" sx={{ px: 4 }}>{editingCompanyId ? "Update Company" : "Register Company"}</Button>
                        {editingCompanyId && <Button variant="outlined" color="inherit" onClick={() => { setEditingCompanyId(null); setFormData(INITIAL_FORM_STATE); }}>Cancel Edit</Button>}
                    </Grid>
                </Grid>
            </Paper>

            {/* Companies List */}
            <Paper sx={{ p: 3, borderRadius: 3 }}>
                <Typography variant="h6" gutterBottom>All Registered Taxi Companies</Typography>
                <List>
                    {companies.map(comp => (
                        <ListItem key={comp.id} divider sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2, py: 2 }}>
                            <Box>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5, flexWrap: 'wrap' }}>
                                    <Typography variant="h6" fontWeight="bold">{comp.name}</Typography>
                                    <Chip label={`slug: ${comp.slug}`} size="small" variant="outlined" />
                                </Box>
                                <Typography variant="body2" color="text.secondary">
                                    Address: {comp.address} | Phone: {comp.phoneNumber} | Link: /book/{comp.slug}
                                </Typography>
                            </Box>

                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
                                <Chip label={comp.active ? "Active" : "Inactive"} color={comp.active ? "success" : "default"} size="small" />
                                <Chip label={comp.showPricing ? "Prices On" : "Prices Off"} color={comp.showPricing ? "info" : "warning"} size="small" />
                                
                                <Button size="small" variant="contained" color="secondary" startIcon={<PersonAddIcon />} onClick={() => handleOpenAdminModal(comp)}>
                                    Create Admin
                                </Button>
                                <Button size="small" variant="outlined" startIcon={<EditIcon />} onClick={() => handleEditClick(comp)}>
                                    Edit
                                </Button>
                                <Button size="small" variant="outlined" onClick={() => handleTogglePricing(comp.id)}>
                                    {comp.showPricing ? "Hide Prices" : "Show Prices"}
                                </Button>
                                <Button size="small" variant="outlined" color={comp.active ? "error" : "success"} onClick={() => handleToggleActive(comp.id)}>
                                    {comp.active ? "Deactivate" : "Activate"}
                                </Button>
                            </Box>
                        </ListItem>
                    ))}
                </List>
            </Paper>

            {/* Modal Dialog for Creating Company Admin */}
            <Dialog open={adminModalOpen} onClose={() => setAdminModalOpen(false)} maxWidth="xs" fullWidth>
                <DialogTitle>Create Admin Login for {selectedCompany?.name}</DialogTitle>
                <Box component="form" onSubmit={handleCreateAdminSubmit}>
                    <DialogContent>
                        <TextField 
                            label="Admin Email" type="email" fullWidth required margin="normal"
                            value={adminForm.email} onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                        />
                        <TextField 
                            label="Temporary Password" type="text" fullWidth required margin="normal"
                            value={adminForm.password} onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                        />
                    </DialogContent>
                    <DialogActions sx={{ p: 2 }}>
                        <Button onClick={() => setadminModalOpen(false)}>Cancel</Button>
                        <Button type="submit" variant="contained">Create Admin</Button>
                    </DialogActions>
                </Box>
            </Dialog>
        </Container>
    );
}