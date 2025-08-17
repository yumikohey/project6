import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  Chip,
  CircularProgress,
  AppBar,
  Toolbar,
  IconButton,
  Avatar,
  Menu,
  MenuItem,
  Alert,
  Snackbar
} from '@mui/material';
import {
  Archive as ArchiveIcon,
  Email as EmailIcon,
  Logout as LogoutIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

interface Email {
  id: string;
  subject: string;
  from: string;
  date: Date;
  snippet: string;
}

interface Cluster {
  name: string;
  emails: Email[];
  color: string;
  count: number;
  latestDate: number;
}

interface Clusters {
  [key: string]: Cluster;
}

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

const Dashboard: React.FC = () => {
  const { user, logout, accessToken } = useAuth();
  const navigate = useNavigate();
  const [clusters, setClusters] = useState<Clusters>({});
  const [loading, setLoading] = useState(true);
  const [archiving, setArchiving] = useState<string | null>(null);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error';
  }>({
    open: false,
    message: '',
    severity: 'success'
  });

  useEffect(() => {
    fetchClusters();
  }, []);

  const fetchClusters = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_BASE_URL}/emails/clusters`, {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      });

      if (response.data.success) {
        setClusters(response.data.clusters);
      }
    } catch (error) {
      console.error('Error fetching clusters:', error);
      setSnackbar({
        open: true,
        message: 'Failed to fetch email clusters',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleArchiveCluster = async (clusterKey: string, clusterName: string) => {
    try {
      setArchiving(clusterKey);
      const cluster = clusters[clusterKey];
      const emailIds = cluster.emails.map(email => email.id);

      const response = await axios.post(`${API_BASE_URL}/emails/archive-cluster`, {
        emailIds,
        clusterName
      }, {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      });

      if (response.data.success) {
        // Remove the archived cluster from state
        const updatedClusters = { ...clusters };
        delete updatedClusters[clusterKey];
        setClusters(updatedClusters);

        setSnackbar({
          open: true,
          message: `Successfully archived ${response.data.archivedCount} emails from "${clusterName}"`,
          severity: 'success'
        });
      }
    } catch (error) {
      console.error('Error archiving cluster:', error);
      setSnackbar({
        open: true,
        message: 'Failed to archive cluster',
        severity: 'error'
      });
    } finally {
      setArchiving(null);
    }
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    logout();
    handleMenuClose();
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString();
  };

  const getClusterIcon = (clusterKey: string) => {
    const icons: { [key: string]: React.ReactNode } = {
      urgent: '🚨',
      meetings: '📅',
      financial: '💰',
      work: '💼',
      social: '👥',
      newsletters: '📰',
      travel: '✈️',
      other: '📧'
    };
    return icons[clusterKey] || '📧';
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
        <CircularProgress size={60} />
      </Box>
    );
  }

  return (
    <>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Gmail Cluster Dashboard
          </Typography>
          
          <Button
            color="inherit"
            startIcon={<RefreshIcon />}
            onClick={fetchClusters}
            sx={{ mr: 2 }}
          >
            Refresh
          </Button>

          <IconButton
            size="large"
            edge="end"
            aria-label="account of current user"
            aria-controls="menu-appbar"
            aria-haspopup="true"
            onClick={handleMenuOpen}
            color="inherit"
          >
            <Avatar src={user?.picture} alt={user?.name}>
              {user?.name?.charAt(0)}
            </Avatar>
          </IconButton>
          
          <Menu
            id="menu-appbar"
            anchorEl={anchorEl}
            anchorOrigin={{
              vertical: 'top',
              horizontal: 'right',
            }}
            keepMounted
            transformOrigin={{
              vertical: 'top',
              horizontal: 'right',
            }}
            open={Boolean(anchorEl)}
            onClose={handleMenuClose}
          >
            <MenuItem onClick={handleLogout}>
              <LogoutIcon sx={{ mr: 1 }} />
              Logout
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          Your Email Clusters
        </Typography>
        
        <Typography variant="body1" color="textSecondary" gutterBottom>
          {Object.keys(clusters).length} clusters found from your last 200 emails
        </Typography>

        {Object.keys(clusters).length === 0 ? (
          <Box textAlign="center" mt={4}>
            <Typography variant="h6" color="textSecondary">
              No email clusters found
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Try refreshing or check if you have emails in your inbox
            </Typography>
          </Box>
        ) : (
          <Grid sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, mt: 2 }}>
            {Object.entries(clusters).map(([clusterKey, cluster]) => (
              <Box key={clusterKey} sx={{ flex: '1 1 300px', minWidth: '300px', maxWidth: '400px' }}>
                <Card 
                  sx={{ 
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    borderLeft: `4px solid ${cluster.color}`
                  }}
                >
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Box display="flex" alignItems="center" mb={2}>
                      <Typography variant="h2" sx={{ mr: 1, fontSize: '1.5rem' }}>
                        {getClusterIcon(clusterKey)}
                      </Typography>
                      <Typography variant="h6" component="h2">
                        {cluster.name}
                      </Typography>
                    </Box>
                    
                    <Chip
                      icon={<EmailIcon />}
                      label={`${cluster.count} emails`}
                      color="primary"
                      variant="outlined"
                      size="small"
                      sx={{ mb: 2 }}
                    />
                    
                    <Typography variant="body2" color="textSecondary">
                      Latest: {formatDate(cluster.latestDate)}
                    </Typography>

                    <Box mt={2}>
                      <Typography variant="body2" fontWeight="bold" gutterBottom>
                        Recent emails:
                      </Typography>
                      {cluster.emails.slice(0, 3).map((email, index) => (
                        <Typography 
                          key={index}
                          variant="caption" 
                          display="block"
                          sx={{ 
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            mb: 0.5
                          }}
                        >
                          {email.subject || 'No subject'}
                        </Typography>
                      ))}
                      {cluster.emails.length > 3 && (
                        <Typography variant="caption" color="textSecondary">
                          +{cluster.emails.length - 3} more emails
                        </Typography>
                      )}
                    </Box>
                  </CardContent>
                  
                  <CardActions>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<ArchiveIcon />}
                      onClick={() => handleArchiveCluster(clusterKey, cluster.name)}
                      disabled={archiving === clusterKey}
                      fullWidth
                    >
                      {archiving === clusterKey ? (
                        <>
                          <CircularProgress size={16} sx={{ mr: 1 }} />
                          Archiving...
                        </>
                      ) : (
                        'Archive All'
                      )}
                    </Button>
                  </CardActions>
                </Card>
              </Box>
            ))}
          </Grid>
        )}
      </Container>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert 
          onClose={() => setSnackbar({ ...snackbar, open: false })} 
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
};

export default Dashboard;
