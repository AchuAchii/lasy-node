const express = require('express');
const router = express.Router();
const fs = require('fs').promises;
const path = require('path');

const PSYCHOLOGY_QUESTIONS_FILE = path.join(__dirname, '../data/psychology-questions.json');

// Evaluate psychology assessment
router.post('/evaluate', async (req, res) => {
    try {
        const { answers, profession } = req.body;
        
        console.log('Psychology evaluation request:', { 
            answersCount: answers ? answers.length : 0, 
            profession: profession || 'not provided' 
        });
        
        if (!answers || !Array.isArray(answers)) {
            console.error('Invalid answers provided:', answers);
            return res.status(400).json({ 
                error: 'Answers are required and must be an array',
                details: 'Please provide answers as an array'
            });
        }
        
        if (answers.length === 0) {
            console.error('Empty answers array');
            return res.status(400).json({ 
                error: 'No answers provided',
                details: 'Please answer all questions before submitting'
            });
        }
        
        // Load psychology questions
        let allQuestions;
        try {
            const data = await fs.readFile(PSYCHOLOGY_QUESTIONS_FILE, 'utf8');
            allQuestions = JSON.parse(data);
            
            if (!allQuestions || typeof allQuestions !== 'object') {
                throw new Error('Invalid questions file format');
            }
        } catch (fileError) {
            console.error('Failed to load psychology questions file:', fileError);
            return res.status(500).json({ 
                error: 'Failed to load psychology questions',
                details: `Could not read questions file: ${fileError.message}`
            });
        }
        
        let questions = [];
        if (profession && allQuestions[profession]) {
            questions = allQuestions[profession];
            console.log(`Using questions for profession: ${profession}`);
        } else if (profession) {
            console.log(`Profession "${profession}" not found, using first available profession`);
            const firstProfession = Object.keys(allQuestions)[0];
            questions = allQuestions[firstProfession] || [];
        } else {
            console.log('No profession provided, using first available profession');
            const firstProfession = Object.keys(allQuestions)[0];
            questions = allQuestions[firstProfession] || [];
        }
        
        if (questions.length === 0) {
            console.error('No questions found for profession:', profession);
            return res.status(400).json({ 
                error: 'No questions found',
                details: `No psychology questions available${profession ? ` for profession "${profession}"` : ''}. Available professions: ${Object.keys(allQuestions).join(', ')}`
            });
        }
        
        console.log(`Evaluating ${answers.length} answers against ${questions.length} questions`);
        
        // Evaluate answers
        const results = [];
        let totalScore = 0;
        
        // Ensure we don't process more answers than questions
        const maxQuestions = Math.min(questions.length, answers.length);
        
        for (let index = 0; index < maxQuestions; index++) {
            const question = questions[index];
            if (!question || !question.question || !Array.isArray(question.options)) {
                console.error(`Invalid question at index ${index}:`, question);
                continue;
            }
            
            const userAnswer = answers[index];
            const answerValue = (userAnswer || '').trim().toLowerCase();
            
            // Score based on answer quality (a=100, b=90, c=80, d=95)
            const scoreMap = { a: 100, b: 90, c: 80, d: 95 };
            const score = scoreMap[answerValue] || 0;
            totalScore += score;
            
            // Get selected option text
            let selectedOption = 'No answer';
            if (answerValue && answerValue.length > 0) {
                const optionIndex = answerValue.charCodeAt(0) - 97;
                if (optionIndex >= 0 && optionIndex < question.options.length) {
                    selectedOption = question.options[optionIndex];
                }
            }
            
            // Generate feedback based on answer
            let feedback = '';
            let isGoodAnswer = false;
            
            switch(index) {
                case 0: // Stress handling
                    if (answerValue === 'a') {
                        feedback = 'Excellent! Systematic approach to stress management shows strong problem-solving skills and emotional intelligence.';
                        isGoodAnswer = true;
                    } else if (answerValue === 'd') {
                        feedback = 'Good self-awareness. Taking breaks shows emotional regulation, though systematic prioritization might be more effective.';
                        isGoodAnswer = true;
                    } else if (answerValue === 'c') {
                        feedback = 'Collaboration is valuable, but developing independent stress management skills is also important for professional growth.';
                    } else {
                        feedback = 'Multitasking under pressure can lead to errors. Consider developing systematic prioritization techniques.';
                    }
                    break;
                case 1: // Motivation
                    if (answerValue === 'b' || answerValue === 'd') {
                        feedback = 'Strong intrinsic motivation! Focus on problem-solving and impact shows genuine passion for the work.';
                        isGoodAnswer = true;
                    } else if (answerValue === 'a') {
                        feedback = 'Career advancement is important, but balancing extrinsic and intrinsic motivation leads to better long-term satisfaction.';
                    } else {
                        feedback = 'Team collaboration is valuable, but also consider what personally drives you beyond external factors.';
                    }
                    break;
                case 2: // Feedback preference
                    if (answerValue === 'a' || answerValue === 'c') {
                        feedback = 'Excellent! Direct and structured feedback shows openness to growth and professional development.';
                        isGoodAnswer = true;
                    } else if (answerValue === 'b') {
                        feedback = 'Private reflection is good, but consider the value of interactive feedback for faster learning.';
                    } else {
                        feedback = 'Informal feedback is comfortable, but structured feedback often provides more actionable insights.';
                    }
                    break;
                default:
                    feedback = 'Your answer has been recorded.';
            }
            
            results.push({
                questionIndex: index,
                question: question.question,
                userAnswer: selectedOption,
                score: score,
                feedback: feedback,
                isGoodAnswer: isGoodAnswer
            });
        }
        
        if (results.length === 0) {
            console.error('No valid results generated');
            return res.status(400).json({ 
                error: 'Failed to evaluate answers',
                details: 'Could not process any answers. Please ensure all questions are answered correctly.'
            });
        }
        
        const averageScore = Math.round(totalScore / results.length);
        const passed = averageScore >= 85;
        
        console.log(`Evaluation complete: score=${averageScore}, passed=${passed}, results=${results.length}`);
        
        // Overall feedback
        let overallFeedback = '';
        if (averageScore >= 90) {
            overallFeedback = 'Outstanding! Your responses demonstrate strong emotional intelligence, self-awareness, and professional maturity.';
        } else if (averageScore >= 85) {
            overallFeedback = 'Very good! You show good understanding of professional behaviors and workplace dynamics.';
        } else if (averageScore >= 75) {
            overallFeedback = 'Good responses overall. Consider reflecting on areas where you can further develop your professional skills.';
        } else {
            overallFeedback = 'Your responses show potential. Focus on developing stronger professional behaviors and self-awareness.';
        }
        
        res.json({
            success: true,
            score: averageScore,
            totalScore: totalScore,
            maxScore: questions.length * 100,
            passed: passed,
            feedback: overallFeedback,
            results: results,
            totalQuestions: questions.length
        });
    } catch (error) {
        console.error('Psychology evaluation error:', error);
        console.error('Error stack:', error.stack);
        console.error('Request body:', req.body);
        
        // Provide more specific error messages
        let errorMessage = 'Failed to evaluate psychology assessment';
        let errorDetails = error.message || 'An unexpected error occurred';
        
        if (error.code === 'ENOENT') {
            errorMessage = 'Psychology questions file not found';
            errorDetails = 'The questions file is missing from the server';
        } else if (error instanceof SyntaxError) {
            errorMessage = 'Invalid questions file format';
            errorDetails = 'The questions file contains invalid JSON';
        }
        
        res.status(500).json({ 
            error: errorMessage,
            details: errorDetails
        });
    }
});

module.exports = router;

