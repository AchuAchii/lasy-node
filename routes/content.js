const express = require('express');
const router = express.Router();
const fs = require('fs').promises;
const path = require('path');

const ESSAY_PROMPTS_FILE = path.join(__dirname, '../data/essay-prompts.json');
const PSYCHOLOGY_QUESTIONS_FILE = path.join(__dirname, '../data/psychology-questions.json');
const CHAT_PROMPTS_FILE = path.join(__dirname, '../data/chat-prompts.json');

// Get essay prompt by profession
router.get('/essay/prompt', async (req, res) => {
    try {
        const profession = req.query.profession || '';
        const data = await fs.readFile(ESSAY_PROMPTS_FILE, 'utf8');
        const prompts = JSON.parse(data);
        
        if (profession && prompts[profession]) {
            res.json(prompts[profession]);
        } else if (profession) {
            const firstProfession = Object.keys(prompts)[0];
            res.json(prompts[firstProfession] || { prompt: '', minCharacters: 500 });
        } else {
            res.json({ prompt: '', minCharacters: 500 });
        }
    } catch (error) {
        console.error('Failed to load essay prompt:', error);
        res.status(500).json({ error: 'Failed to load essay prompt' });
    }
});

// Get psychology questions by profession
router.get('/psychology/questions', async (req, res) => {
    try {
        const profession = req.query.profession || '';
        const data = await fs.readFile(PSYCHOLOGY_QUESTIONS_FILE, 'utf8');
        const questions = JSON.parse(data);
        
        if (profession && questions[profession]) {
            res.json(questions[profession]);
        } else if (profession) {
            const firstProfession = Object.keys(questions)[0];
            res.json(questions[firstProfession] || []);
        } else {
            res.json([]);
        }
    } catch (error) {
        console.error('Failed to load psychology questions:', error);
        res.status(500).json({ error: 'Failed to load psychology questions' });
    }
});

// Get chat prompts by profession
router.get('/chat/prompts', async (req, res) => {
    try {
        const profession = req.query.profession || '';
        const data = await fs.readFile(CHAT_PROMPTS_FILE, 'utf8');
        const prompts = JSON.parse(data);
        
        if (profession && prompts[profession]) {
            res.json(prompts[profession]);
        } else if (profession) {
            const firstProfession = Object.keys(prompts)[0];
            res.json(prompts[firstProfession] || { initialMessage: '', questions: [] });
        } else {
            res.json({ initialMessage: '', questions: [] });
        }
    } catch (error) {
        console.error('Failed to load chat prompts:', error);
        res.status(500).json({ error: 'Failed to load chat prompts' });
    }
});

module.exports = router;

