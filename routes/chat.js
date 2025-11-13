const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

// Load chat prompts
const promptsData = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/chat-prompts.json'), 'utf-8'));

// GET /prompts: return prompts for profession or default
router.get('/prompts', (req, res) => {
  const profession = req.query.profession || 'default';
  const prompts = promptsData[profession] || promptsData['default'];
  res.json(prompts);
});

// POST /respond: simple reply based on message
router.post('/respond', (req, res) => {
  const { message } = req.body;
  let reply;
  if (message) {
    const words = message.trim().split(/\s+/);
    reply = `Thank you for your response. Could you elaborate more on ${words[0]}?`;
  } else {
    reply = 'Thank you for your response. Could you tell me more?';
  }
  res.json({ reply });
});

// GET / : return default prompts as fallback
router.get('/', (req, res) => {
  const prompts = promptsData['default'];
  res.json(prompts);
});

module.exports = router;
