const express = require('express');
const router = express.Router();
const fs = require('fs').promises;
const path = require('path');

const ESSAY_PROMPTS_FILE = path.join(__dirname, '../data/essay-prompts.json');

// Evaluate essay with AI
router.post('/evaluate', async (req, res) => {
    try {
        const { essay, profession, prompt } = req.body;
        
        if (!essay || !essay.trim()) {
            return res.status(400).json({ error: 'Essay text is required' });
        }
        
        // Get essay prompt for context
        let essayPrompt = prompt || '';
        if (profession) {
            try {
                const promptsData = await fs.readFile(ESSAY_PROMPTS_FILE, 'utf8');
                const prompts = JSON.parse(promptsData);
                if (prompts[profession]) {
                    essayPrompt = prompts[profession].prompt || essayPrompt;
                }
            } catch (error) {
                console.warn('Could not load essay prompt:', error);
            }
        }
        
        // AI Evaluation Logic
        // For now, we'll use a rule-based evaluation
        // In production, you can integrate with OpenAI API or other AI services
        
        const evaluation = evaluateEssayWithAI(essay, essayPrompt, profession);
        
        res.json({
            success: true,
            score: evaluation.score,
            feedback: evaluation.feedback,
            strengths: evaluation.strengths,
            improvements: evaluation.improvements,
            passed: evaluation.score >= 70,
            wordCount: evaluation.wordCount,
            charCount: evaluation.charCount
        });
    } catch (error) {
        console.error('Essay evaluation error:', error);
        res.status(500).json({ error: 'Failed to evaluate essay' });
    }
});

function evaluateEssayWithAI(essay, prompt, profession) {
    const text = essay.trim();
    const charCount = text.length;
    const wordCount = text.split(/\s+/).filter(Boolean).length;
    
    // Base score calculation
    let score = 0;
    const feedback = [];
    const strengths = [];
    const improvements = [];
    
    // Length assessment
    if (charCount >= 500) {
        score += 20;
        feedback.push('✓ Meets minimum length requirement');
    } else {
        score += Math.round((charCount / 500) * 20);
        improvements.push(`Essay is too short. Aim for at least 500 characters (currently ${charCount}).`);
    }
    
    if (wordCount >= 100) {
        score += 10;
        strengths.push('Good word count demonstrates thoroughness');
    } else {
        improvements.push('Consider expanding your response with more detail.');
    }
    
    // Structure assessment
    const hasParagraphs = (text.match(/\n\n/g) || []).length >= 1;
    const sentenceCount = (text.match(/[.!?]+/g) || []).length;
    
    if (hasParagraphs) {
        score += 15;
        strengths.push('Well-structured with clear paragraphs');
    } else {
        score += 5;
        improvements.push('Consider organizing your essay into clear paragraphs for better readability.');
    }
    
    if (sentenceCount >= 5) {
        score += 10;
    } else {
        improvements.push('Use more complete sentences to develop your ideas.');
    }
    
    // Content quality indicators
    const hasProfessionalTerms = /(professional|experience|skills|development|analysis|solution|strategy|implementation|challenge|approach)/i.test(text);
    const hasExamples = /(example|instance|case|scenario|situation|project)/i.test(text);
    const hasConnectors = /(however|therefore|furthermore|moreover|additionally|consequently|because|since|although)/i.test(text);
    
    if (hasProfessionalTerms) {
        score += 15;
        strengths.push('Uses appropriate professional terminology');
    } else {
        improvements.push('Incorporate more professional terminology relevant to your field.');
    }
    
    if (hasExamples) {
        score += 15;
        strengths.push('Includes concrete examples or cases');
    } else {
        improvements.push('Add specific examples or case studies to support your points.');
    }
    
    if (hasConnectors) {
        score += 10;
        strengths.push('Good use of transition words for flow');
    } else {
        improvements.push('Use transition words to connect ideas and improve flow.');
    }
    
    // Critical thinking indicators
    const hasAnalysis = /(analyze|evaluate|consider|examine|assess|compare|contrast)/i.test(text);
    const hasConclusion = /(conclusion|summary|in conclusion|to summarize|overall|therefore)/i.test(text);
    
    if (hasAnalysis) {
        score += 10;
        strengths.push('Demonstrates analytical thinking');
    } else {
        improvements.push('Include more analysis and evaluation of the topic.');
    }
    
    if (hasConclusion) {
        score += 5;
        strengths.push('Includes conclusion or summary');
    } else {
        improvements.push('Consider adding a conclusion to summarize your main points.');
    }
    
    // Ensure score is within bounds
    score = Math.max(50, Math.min(100, score));
    
    // Generate overall feedback
    let overallFeedback = '';
    if (score >= 85) {
        overallFeedback = 'Excellent essay! Your response demonstrates strong writing skills, clear structure, and thoughtful analysis.';
    } else if (score >= 70) {
        overallFeedback = 'Good essay with solid content and structure. Consider the suggestions below to further strengthen your response.';
    } else if (score >= 60) {
        overallFeedback = 'Your essay shows promise but needs improvement in several areas. Focus on the suggestions below to enhance your response.';
    } else {
        overallFeedback = 'Your essay needs significant improvement. Please review the feedback below and revise your response.';
    }
    
    return {
        score,
        feedback: overallFeedback,
        strengths: strengths.length > 0 ? strengths : ['Your essay addresses the prompt.'],
        improvements: improvements.length > 0 ? improvements : ['Continue to develop your ideas further.'],
        wordCount,
        charCount
    };
}

module.exports = router;

