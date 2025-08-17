const Imap = require('node-imap');
const { simpleParser } = require('mailparser');
const natural = require('natural');
const { google } = require('googleapis');

class EmailService {
  constructor() {
    this.tokenizer = new natural.WordTokenizer();
    this.stemmer = natural.PorterStemmer;
    this.classifier = new natural.BayesClassifier();
    this.initializeClassifier();
  }

  // Initialize the email classifier with predefined categories
  initializeClassifier() {
    // Training data for email classification
    const trainingData = [
      // Urgent Actions
      { text: 'urgent action required deadline tomorrow', category: 'urgent' },
      { text: 'immediate response needed asap', category: 'urgent' },
      { text: 'please respond by end of day', category: 'urgent' },
      
      // Meeting Requests
      { text: 'meeting invitation calendar invite', category: 'meetings' },
      { text: 'schedule call appointment', category: 'meetings' },
      { text: 'zoom teams meeting', category: 'meetings' },
      
      // Financial/Bills
      { text: 'invoice payment due bill', category: 'financial' },
      { text: 'bank statement account balance', category: 'financial' },
      { text: 'receipt purchase transaction', category: 'financial' },
      
      // Work Projects
      { text: 'project update status report', category: 'work' },
      { text: 'task assignment deadline', category: 'work' },
      { text: 'team collaboration document', category: 'work' },
      
      // Social/Personal
      { text: 'birthday party invitation', category: 'social' },
      { text: 'family friend personal', category: 'social' },
      { text: 'social media notification', category: 'social' },
      
      // Newsletters/Subscriptions
      { text: 'newsletter subscription unsubscribe', category: 'newsletters' },
      { text: 'marketing promotion offer', category: 'newsletters' },
      { text: 'weekly digest update', category: 'newsletters' },
      
      // Travel/Bookings
      { text: 'flight booking confirmation', category: 'travel' },
      { text: 'hotel reservation itinerary', category: 'travel' },
      { text: 'travel booking confirmation', category: 'travel' }
    ];

    // Train the classifier
    trainingData.forEach(item => {
      this.classifier.addDocument(item.text, item.category);
    });
    
    this.classifier.train();
  }

  // Fetch emails using Gmail API (more reliable than IMAP)
  async fetchEmailsViaAPI(auth, maxResults = 200) {
    try {
      const gmail = google.gmail({ version: 'v1', auth });
      
      // Get list of messages
      const response = await gmail.users.messages.list({
        userId: 'me',
        maxResults: maxResults,
        q: 'in:inbox'
      });

      if (!response.data.messages) {
        return [];
      }

      // Fetch detailed information for each message
      const emails = await Promise.all(
        response.data.messages.map(async (message) => {
          const messageDetail = await gmail.users.messages.get({
            userId: 'me',
            id: message.id,
            format: 'full'
          });

          return this.parseGmailMessage(messageDetail.data);
        })
      );

      return emails.filter(email => email !== null);
    } catch (error) {
      console.error('Error fetching emails via API:', error);
      throw error;
    }
  }

  // Parse Gmail API message format
  parseGmailMessage(message) {
    try {
      const headers = message.payload.headers;
      const getHeader = (name) => {
        const header = headers.find(h => h.name.toLowerCase() === name.toLowerCase());
        return header ? header.value : '';
      };

      let body = '';
      if (message.payload.body && message.payload.body.data) {
        body = Buffer.from(message.payload.body.data, 'base64').toString();
      } else if (message.payload.parts) {
        // Handle multipart messages
        const textPart = message.payload.parts.find(part => 
          part.mimeType === 'text/plain' || part.mimeType === 'text/html'
        );
        if (textPart && textPart.body && textPart.body.data) {
          body = Buffer.from(textPart.body.data, 'base64').toString();
        }
      }

      return {
        id: message.id,
        threadId: message.threadId,
        subject: getHeader('Subject'),
        from: getHeader('From'),
        to: getHeader('To'),
        date: new Date(parseInt(message.internalDate)),
        body: body.substring(0, 1000), // Limit body length for processing
        snippet: message.snippet,
        labelIds: message.labelIds || []
      };
    } catch (error) {
      console.error('Error parsing message:', error);
      return null;
    }
  }

  // Cluster emails into actionable groups
  clusterEmails(emails) {
    const clusters = {
      urgent: { name: 'Urgent Actions Required', emails: [], color: '#ff4444' },
      meetings: { name: 'Meeting Requests', emails: [], color: '#4444ff' },
      financial: { name: 'Financial/Bills', emails: [], color: '#44ff44' },
      work: { name: 'Work Projects', emails: [], color: '#ffaa44' },
      social: { name: 'Social/Personal', emails: [], color: '#ff44ff' },
      newsletters: { name: 'Newsletters/Subscriptions', emails: [], color: '#44ffff' },
      travel: { name: 'Travel/Bookings', emails: [], color: '#aa44ff' },
      other: { name: 'Other', emails: [], color: '#888888' }
    };

    emails.forEach(email => {
      const category = this.classifyEmail(email);
      if (clusters[category]) {
        clusters[category].emails.push(email);
      } else {
        clusters.other.emails.push(email);
      }
    });

    // Filter out empty clusters and add metadata
    const result = {};
    Object.keys(clusters).forEach(key => {
      if (clusters[key].emails.length > 0) {
        result[key] = {
          ...clusters[key],
          count: clusters[key].emails.length,
          latestDate: Math.max(...clusters[key].emails.map(e => e.date.getTime()))
        };
      }
    });

    return result;
  }

  // Classify individual email
  classifyEmail(email) {
    const text = `${email.subject} ${email.from} ${email.snippet}`.toLowerCase();
    
    // Check for urgent keywords first
    const urgentKeywords = ['urgent', 'asap', 'immediate', 'deadline', 'expires', 'due today'];
    if (urgentKeywords.some(keyword => text.includes(keyword))) {
      return 'urgent';
    }

    // Check for meeting keywords
    const meetingKeywords = ['meeting', 'calendar', 'invite', 'zoom', 'teams', 'call', 'appointment'];
    if (meetingKeywords.some(keyword => text.includes(keyword))) {
      return 'meetings';
    }

    // Check for financial keywords
    const financialKeywords = ['invoice', 'payment', 'bill', 'bank', 'receipt', 'transaction', 'paypal'];
    if (financialKeywords.some(keyword => text.includes(keyword))) {
      return 'financial';
    }

    // Check for travel keywords
    const travelKeywords = ['flight', 'hotel', 'booking', 'reservation', 'itinerary', 'travel', 'trip'];
    if (travelKeywords.some(keyword => text.includes(keyword))) {
      return 'travel';
    }

    // Check for newsletter keywords
    const newsletterKeywords = ['newsletter', 'unsubscribe', 'marketing', 'promotion', 'digest'];
    if (newsletterKeywords.some(keyword => text.includes(keyword))) {
      return 'newsletters';
    }

    // Use the trained classifier for remaining emails
    const classification = this.classifier.classify(text);
    return classification || 'other';
  }

  // Archive emails in a cluster using Gmail API
  async archiveCluster(auth, emailIds) {
    try {
      const gmail = google.gmail({ version: 'v1', auth });
      
      // Archive each email by removing INBOX label
      const results = await Promise.all(
        emailIds.map(async (emailId) => {
          return await gmail.users.messages.modify({
            userId: 'me',
            id: emailId,
            requestBody: {
              removeLabelIds: ['INBOX']
            }
          });
        })
      );

      return {
        success: true,
        archivedCount: results.length,
        results: results
      };
    } catch (error) {
      console.error('Error archiving emails:', error);
      throw error;
    }
  }
}

module.exports = EmailService;
