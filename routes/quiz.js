const express = require('express');
const router = express.Router();
const fs = require('fs').promises;
const path = require('path');

const QUESTIONS_FILE = path.join(__dirname, '../data/questions.json');

// Get questions
router.get('/questions', async (req, res) => {
    try {
        const profession = req.query.profession || '';
        const data = await fs.readFile(QUESTIONS_FILE, 'utf8');
        const allQuestions = JSON.parse(data);
        
        // If profession is provided and exists, return questions for that profession
        if (profession && allQuestions[profession]) {
            console.log(`Loading questions for profession: ${profession}`);
            res.json(allQuestions[profession]);
        } else if (profession) {
            // Profession not found, return default (first profession's questions)
            const firstProfession = Object.keys(allQuestions)[0];
            console.warn(`Profession "${profession}" not found, using default: ${firstProfession}`);
            res.json(allQuestions[firstProfession] || []);
        } else {
            // No profession specified, return all questions (backward compatibility)
            console.warn('No profession specified, returning all questions');
            res.json(allQuestions);
        }
    } catch (error) {
        console.error('Failed to load questions:', error);
        res.status(500).json({ error: 'Failed to load questions' });
    }
});

// Submit quiz answers
router.post('/submit', async (req, res) => {
    try {
        const { answers, profession } = req.body; // answers: { "0": 1, "1": 3, ... }

        const data = await fs.readFile(QUESTIONS_FILE, 'utf8');
        const allQuestions = JSON.parse(data);
        
        // Get questions for the specified profession
        let questions = [];
        if (profession && allQuestions[profession]) {
            questions = allQuestions[profession];
        } else if (profession) {
            // Fallback to first profession if specified profession not found
            const firstProfession = Object.keys(allQuestions)[0];
            questions = allQuestions[firstProfession] || [];
        } else {
            // Backward compatibility: if no profession, use first profession
            const firstProfession = Object.keys(allQuestions)[0];
            questions = allQuestions[firstProfession] || [];
        }

        let score = 0;
        const results = [];

        questions.forEach((q, index) => {
            const userAnswer = answers[index] !== undefined ? parseInt(answers[index]) : -1;
            const isCorrect = userAnswer === q.correct;
            if (isCorrect) score++;

            results.push({
                questionIndex: index,
                question: q.question,
                userAnswer: userAnswer >= 0 ? q.options[userAnswer] : 'No answer',
                correctAnswer: q.options[q.correct],
                isCorrect,
                explanation: q.explanation || ''
            });
        });

        const passed = score >= 7; // 70% of 10 questions

        res.json({
            success: true,
            score,
            total: questions.length,
            passed,
            results
        });
    } catch (error) {
        console.error('Failed to process quiz:', error);
        res.status(500).json({ error: 'Failed to process quiz' });
    }
});

module.exports = router;
