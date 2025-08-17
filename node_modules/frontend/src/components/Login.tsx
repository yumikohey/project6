import React from 'react';
import {
  Container,
  Paper,
  Typography,
  Button,
  Box,
  CircularProgress
} from '@mui/material';
import { Google as GoogleIcon } from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';

const Login: React.FC = () => {
  const { login, loading } = useAuth();

  const handleGoogleLogin = async () => {
    try {
      await login();
    } catch (error) {
      console.error('Login failed:', error);
    }
  };

  return (
    <Container maxWidth="sm">
      <Box
        display="flex"
        flexDirection="column"
        alignItems="center"
        justifyContent="center"
        minHeight="100vh"
      >
        <Paper
          elevation={3}
          sx={{
            padding: 4,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            width: '100%',
            maxWidth: 400
          }}
        >
          <Typography variant="h4" component="h1" gutterBottom align="center">
            Gmail Cluster
          </Typography>
          
          <Typography variant="body1" color="textSecondary" align="center" sx={{ mb: 3 }}>
            Organize your Gmail into actionable clusters and manage them with one-click archiving.
          </Typography>

          <Box sx={{ mb: 2 }}>
            <Typography variant="h6" align="center" gutterBottom>
              Features:
            </Typography>
            <Typography variant="body2" color="textSecondary" align="center">
              • Intelligent email clustering
            </Typography>
            <Typography variant="body2" color="textSecondary" align="center">
              • One-click archive per cluster
            </Typography>
            <Typography variant="body2" color="textSecondary" align="center">
              • Last 200 emails analysis
            </Typography>
          </Box>

          <Button
            variant="contained"
            size="large"
            startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <GoogleIcon />}
            onClick={handleGoogleLogin}
            disabled={loading}
            sx={{
              mt: 2,
              py: 1.5,
              px: 4,
              fontSize: '1.1rem',
              textTransform: 'none'
            }}
            fullWidth
          >
            {loading ? 'Connecting...' : 'Sign in with Google'}
          </Button>

          <Typography variant="caption" color="textSecondary" align="center" sx={{ mt: 2 }}>
            We'll access your Gmail to organize and manage your emails.
            Your data is processed securely and never stored permanently.
          </Typography>
        </Paper>
      </Box>
    </Container>
  );
};

export default Login;
