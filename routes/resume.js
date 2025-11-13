const express = require('express');
const fs = require('fs').promises;
const path = require('path');

const router = express.Router();

// helper function to evaluate resume against ATS profile
async function evaluateResume(resumeText, profession) {
  // load ATS profiles from JSON file
  const filePath = path.join(__dirname, '..', 'data', 'ats-profiles.json');
  const data = await fs.readFile(filePath, 'utf-8');
  const profiles = JSON.parse(data);
  const profile = profiles[profession] || profiles['default'] || null;
  if (!profile) {
    return { error: 'Profile not found for profession' };
  }
  const resumeLower = resumeText.toLowerCase();
  const matched = profile.must_have.filter(keyword =>
    resumeLower.includes(keyword.toLowerCase())
  );
  const missing = profile.must_have.filter(keyword =>
    !resumeLower.includes(keyword.toLowerCase())
  );
  const score =
    profile.must_have.length > 0
      ? Math.round((matched.length / profile.must_have.length) * 100)
      : 0;
  const passed = score >= profile.threshold;
  return {
    profession,
    score,
    passed,
    threshold: profile.threshold,
    matchedKeywords: matched,
    missingKeywords: missing,
    summary: profile.summary,
    focus_areas: profile.focus_areas,
  };
}

// POST /submit to evaluate resume
router.post('/submit', async (req, res) => {
  const { resumeText, profession } = req.body;
  if (!resumeText || !profession) {
    return res.status(400).json({ error: 'resumeText and profession are required' });
  }
  try {
    const result = await evaluateResume(resumeText, profession);
    if (result.error) {
      return res.status(400).json({ error: result.error });
    }
    res.json(result);
  } catch (err) {
    console.error('Resume evaluation error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Alias: POST / to evaluate resume (for convenience)
router.post('/', async (req, res) => {
  const { resumeText, profession } = req.body;
  if (!resumeText || !profession) {
    return res.status(400).json({ error: 'resumeText and profession are required' });
  }
  try {
    const result = await evaluateResume(resumeText, profession);
    if (result.error) {
      return res.status(400).json({ error: result.error });
    }
    res.json(result);
  } catch (err) {
    console.error('Resume evaluation error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
