require('dotenv').config();
const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const fs = require('fs').promises;
const connectDB = require('./config/database');

const app = express();
const PORT = process.env.PORT || 3000;

// Connect to MongoDB
connectDB().catch(err => {
  
  console.error('Failed to connect to MongoDB:', err);
  // ใน production อาจจะต้องการ exit
  // process.exit(1);
});

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// API Routes - MUST be before static files middleware
app.use('/api/auth', require('./routes/auth'));
app.use('/api/quiz', require('./routes/quiz'));
app.use('/api/content', require('./routes/content'));
app.use('/api/essay', require('./routes/essay'));
app.use('/api/psychology', require('./routes/psychology'));
app.use('/api/mcq', require('./routes/quiz'));
app.use('/api/resume', require('./routes/resume'));
app.use('/api/chat', require('./routes/chat'));


// ATS profiles route
app.get('/api/ats/profiles', async (req, res) => {
  try {
    const filePath = path.join(__dirname, 'data', 'ats-profiles.json');
    console.log('Loading ATS profiles from:', filePath);
    // Check if file exists
    try {
      await fs.access(filePath);
    } catch (accessError) {
      console.error('ATS profiles file not found:', filePath);
      return res.status(404).json({ error: 'ATS profiles file not found' });
    }
    const raw = await fs.readFile(filePath, 'utf-8');
    const profiles = JSON.parse(raw);
    console.log('ATS profiles loaded successfully, professions:', Object.keys(profiles));
    res.json(profiles);
  } catch (error) {
    console.error('Failed to load ATS profiles:', error);
    res.status(500).json({
      error: 'Unable to load ATS profiles',
      details: error.message
    });
  }
});

// Static files - MUST be after API routes
app.use(express.static('public'));

// Routes
app.get('/', (req, res) => {
  res.render('index');
});
app.get('/login', (req, res) => {
  res.render('login');
});
app.get('/register', (req, res) => {
  res.render('register');
});
app.get('/profile', (req, res) => {
  res.render('profile');
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send('Server error!');
});

// Export for Vercel serverless
module.exports = app;

// Start server (only for local development)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}
