import React, { useState } from 'react';
import { Container, Paper, Typography, TextField, Button, Box, CircularProgress } from '@mui/material';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

export default function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/auth/authenticate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            if (!res.ok) throw new Error("Invalid email or password.");
            
            const data = await res.json();
            
            // Save token securely in localStorage
            localStorage.setItem('authToken', data.token);
            toast.success("Logged in successfully!");
            
            // Redirect to root (Dispatch or Super Admin depending on role)
            navigate('/');
            window.location.reload(); // Refresh app state

        } catch (err) {
            toast.error(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Container component="main" maxWidth="xs" sx={{ mt: 12 }}>
            <Paper elevation={4} sx={{ p: 4, display: 'flex', flexDirection: 'column', alignItems: 'center', borderRadius: 3 }}>
                <Typography component="h1" variant="h5" fontWeight="bold" gutterBottom>
                    Tablo Cabs Admin Login
                </Typography>
                <Box component="form" onSubmit={handleLogin} sx={{ mt: 1, width: '100%' }}>
                    <TextField
                        margin="normal" required fullWidth
                        label="Email Address"
                        autoComplete="email" autoFocus
                        value={email} onChange={e => setEmail(e.target.value)}
                    />
                    <TextField
                        margin="normal" required fullWidth
                        name="password" label="Password"
                        type="password" autoComplete="current-password"
                        value={password} onChange={e => setPassword(e.target.value)}
                    />
                    <Button
                        type="submit" fullWidth variant="contained"
                        disabled={isLoading}
                        sx={{ mt: 3, mb: 2, py: 1.5, fontWeight: 'bold' }}
                    >
                        {isLoading ? <CircularProgress size={24} color="inherit" /> : "Sign In"}
                    </Button>
                </Box>
            </Paper>
        </Container>
    );
}