const express = require('express');
const { google } = require('googleapis');
const EmailService = require('../services/emailService');
const { oauth2Client } = require('../config/oauth');

const router = express.Router();
const emailService = new EmailService();

// Middleware to verify authentication
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  oauth2Client.setCredentials({ access_token: token });
  req.auth = oauth2Client;
  next();
};

// Get clustered emails
router.get('/clusters', authenticateToken, async (req, res) => {
  try {
    console.log('Fetching emails for clustering...');
    
    // Fetch emails using Gmail API
    const emails = await emailService.fetchEmailsViaAPI(req.auth, 200);
    console.log(`Fetched ${emails.length} emails`);

    // Cluster the emails
    const clusters = emailService.clusterEmails(emails);
    console.log(`Created ${Object.keys(clusters).length} clusters`);

    res.json({
      success: true,
      clusters: clusters,
      totalEmails: emails.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching clustered emails:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch and cluster emails',
      details: error.message
    });
  }
});

// Get individual email details
router.get('/:emailId', authenticateToken, async (req, res) => {
  try {
    const { emailId } = req.params;
    const gmail = google.gmail({ version: 'v1', auth: req.auth });
    
    const message = await gmail.users.messages.get({
      userId: 'me',
      id: emailId,
      format: 'full'
    });

    const parsedEmail = emailService.parseGmailMessage(message.data);
    
    res.json({
      success: true,
      email: parsedEmail
    });
  } catch (error) {
    console.error('Error fetching email details:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch email details',
      details: error.message
    });
  }
});

// Archive entire cluster
router.post('/archive-cluster', authenticateToken, async (req, res) => {
  try {
    const { emailIds, clusterName } = req.body;

    if (!emailIds || !Array.isArray(emailIds) || emailIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Email IDs array is required'
      });
    }

    console.log(`Archiving cluster "${clusterName}" with ${emailIds.length} emails`);

    // Archive the emails
    const result = await emailService.archiveCluster(req.auth, emailIds);

    res.json({
      success: true,
      message: `Successfully archived ${result.archivedCount} emails from "${clusterName}" cluster`,
      archivedCount: result.archivedCount,
      clusterName: clusterName
    });
  } catch (error) {
    console.error('Error archiving cluster:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to archive cluster',
      details: error.message
    });
  }
});

// Archive individual email
router.post('/archive/:emailId', authenticateToken, async (req, res) => {
  try {
    const { emailId } = req.params;
    
    const result = await emailService.archiveCluster(req.auth, [emailId]);

    res.json({
      success: true,
      message: 'Email archived successfully',
      emailId: emailId
    });
  } catch (error) {
    console.error('Error archiving email:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to archive email',
      details: error.message
    });
  }
});

// Get email statistics
router.get('/stats/overview', authenticateToken, async (req, res) => {
  try {
    const emails = await emailService.fetchEmailsViaAPI(req.auth, 200);
    const clusters = emailService.clusterEmails(emails);

    const stats = {
      totalEmails: emails.length,
      totalClusters: Object.keys(clusters).length,
      clusterBreakdown: {},
      oldestEmail: null,
      newestEmail: null
    };

    // Calculate cluster breakdown
    Object.keys(clusters).forEach(key => {
      stats.clusterBreakdown[key] = {
        name: clusters[key].name,
        count: clusters[key].count,
        percentage: Math.round((clusters[key].count / emails.length) * 100)
      };
    });

    // Find oldest and newest emails
    if (emails.length > 0) {
      const dates = emails.map(e => e.date.getTime());
      stats.oldestEmail = new Date(Math.min(...dates));
      stats.newestEmail = new Date(Math.max(...dates));
    }

    res.json({
      success: true,
      stats: stats
    });
  } catch (error) {
    console.error('Error fetching email stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch email statistics',
      details: error.message
    });
  }
});

module.exports = router;
