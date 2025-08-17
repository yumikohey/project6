import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Paper,
  Button,
  CircularProgress,
  AppBar,
  Toolbar,
  IconButton
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  Archive as ArchiveIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';

interface EmailData {
  id: string;
  subject: string;
  from: string;
  to: string;
  date: Date;
  body: string;
  snippet: string;
}

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const EmailDetail: React.FC = () => {
  const { accessToken } = useAuth();
  const navigate = useNavigate();
  const { emailId } = useParams<{ emailId: string }>();
  const [email, setEmail] = useState<EmailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [archiving, setArchiving] = useState(false);

  useEffect(() => {
    if (emailId) {
      fetchEmailDetail(emailId);
    }
  }, [emailId]);

  const fetchEmailDetail = async (id: string) => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_BASE_URL}/emails/${id}`, {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      });

      if (response.data.success) {
        setEmail(response.data.email);
      }
    } catch (error) {
      console.error('Error fetching email detail:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleArchive = async () => {
    if (!emailId) return;

    try {
      setArchiving(true);
      await axios.post(`${API_BASE_URL}/emails/archive/${emailId}`, {}, {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      });

      // Navigate back to dashboard after archiving
      navigate('/dashboard');
    } catch (error) {
      console.error('Error archiving email:', error);
    } finally {
      setArchiving(false);
    }
  };

  const handleBack = () => {
    navigate('/dashboard');
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
        <CircularProgress size={60} />
      </Box>
    );
  }

  if (!email) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Typography variant="h6" color="error">
          Email not found
        </Typography>
        <Button onClick={handleBack} sx={{ mt: 2 }}>
          Back to Dashboard
        </Button>
      </Container>
    );
  }

  return (
    <>
      <AppBar position="static">
        <Toolbar>
          <IconButton
            size="large"
            edge="start"
            color="inherit"
            aria-label="back"
            onClick={handleBack}
            sx={{ mr: 2 }}
          >
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Email Detail
          </Typography>
          <Button
            color="inherit"
            startIcon={<ArchiveIcon />}
            onClick={handleArchive}
            disabled={archiving}
          >
            {archiving ? 'Archiving...' : 'Archive'}
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
        <Paper elevation={3} sx={{ p: 3 }}>
          <Typography variant="h5" gutterBottom>
            {email.subject || 'No Subject'}
          </Typography>
          
          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" color="textSecondary">
              <strong>From:</strong> {email.from}
            </Typography>
            <Typography variant="body2" color="textSecondary">
              <strong>To:</strong> {email.to}
            </Typography>
            <Typography variant="body2" color="textSecondary">
              <strong>Date:</strong> {new Date(email.date).toLocaleString()}
            </Typography>
          </Box>

          <Box sx={{ mt: 3 }}>
            <Typography variant="body1" component="div" sx={{ whiteSpace: 'pre-wrap' }}>
              {email.body || email.snippet}
            </Typography>
          </Box>
        </Paper>
      </Container>
    </>
  );
};

export default EmailDetail;
