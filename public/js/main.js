// Global state
let currentStage = 1;
let isLoggedIn = false;
let quizTimer = null;
let timeRemaining = 600; // 10 minutes in seconds
let quizAnswers = {};
let currentQuestion = 0;
let quizQuestions = [];

const STAGE_ORDER = [
    { key: 'resume', title: 'Resume Review' },
    { key: 'quiz', title: 'MCQ Assessment' },
    { key: 'essay', title: 'Essay Writing' },
    { key: 'psychology', title: 'Psychology Assessment' },
    { key: 'chat', title: 'AI Chat Interview' }
];

const USER_STATS_KEY_PREFIX = 'tryhier_user_stats_v1';
function getUserStatsKey(email) {
    const keyEmail = email || localStorage.getItem('currentUserEmail');
    return `${USER_STATS_KEY_PREFIX}_${keyEmail || 'guest'}`;
}

function ensureUserStats(email) {
    const key = getUserStatsKey(email);
    if (!localStorage.getItem(key)) {
        localStorage.setItem(key, JSON.stringify(defaultUserStats()));
    }
}

const CONTACT_MESSAGES_KEY = 'tryhire_contact_messages';
function getStoredContactMessages() {
    const raw = localStorage.getItem(CONTACT_MESSAGES_KEY);
    if (!raw) return [];
    try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
        console.warn('Failed to parse stored contact messages', error);
        return [];
    }
}

function saveContactMessage(entry) {
    const messages = getStoredContactMessages();
    messages.unshift(entry);
    if (messages.length > 50) {
        messages.length = 50;
    }
    localStorage.setItem(CONTACT_MESSAGES_KEY, JSON.stringify(messages));
}

const ATS_PROFILES_PATH = '/api/ats/profiles';
let atsProfiles = {};
let atsProfilesLoaded = false;
let atsProfilesLoadingPromise = null;
let latestATSResult = null;

async function loadATSProfiles() {
    if (atsProfilesLoaded) {
        return atsProfiles;
    }
    if (atsProfilesLoadingPromise) {
        return atsProfilesLoadingPromise;
    }
    console.log('Fetching ATS profiles from:', ATS_PROFILES_PATH);
    atsProfilesLoadingPromise = fetch(ATS_PROFILES_PATH, { cache: 'no-store' })
        .then(async (res) => {
            if (!res.ok) {
                const errorData = await res.json().catch(() => ({}));
                const errorMsg = errorData.error || `Failed to load ATS profiles (${res.status})`;
                console.error('ATS profiles fetch failed:', {
                    status: res.status,
                    statusText: res.statusText,
                    error: errorMsg
                });
                throw new Error(errorMsg);
            }
            const data = await res.json();
            if (!data || typeof data !== 'object') {
                throw new Error('Invalid ATS profiles data format');
            }
            atsProfiles = data;
            atsProfilesLoaded = true;
            console.log('ATS profiles loaded successfully:', Object.keys(atsProfiles));
            return atsProfiles;
        })
        .catch((error) => {
            console.error('Unable to load ATS profiles:', error);
            atsProfiles = {};
            atsProfilesLoaded = false;
            // Re-throw with more context
            if (error.message.includes('404') || error.message.includes('Failed to fetch')) {
                throw new Error('Cannot connect to server. Please ensure the server is running and try refreshing the page.');
            }
            throw error;
        })
        .finally(() => {
            atsProfilesLoadingPromise = null;
        });
    return atsProfilesLoadingPromise;
}

function getATSProfile(profession) {
    if (!profession) return null;
    const profile = atsProfiles[profession] || null;
    if (profile && !profile.name) {
        profile.name = profession;
    }
    return profile;
}

function normalizeATSText(text = '') {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9+#/.\s&-]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function keywordMatches(normalizedText, keyword) {
    if (!normalizedText || !keyword) return false;
    const cleanedKeyword = keyword.toLowerCase().trim();
    if (!cleanedKeyword) return false;
    if (normalizedText.includes(cleanedKeyword)) return true;
    const escaped = cleanedKeyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
    const pattern = new RegExp(`(^|\\s)${escaped}(?=\\s|$)`, 'i');
    return pattern.test(normalizedText);
}

function buildATSKeywordList(profile) {
    const collections = [
        ...(profile.must_have || []),
        ...(profile.keywords || []),
        ...(profile.tools || []),
        ...(profile.soft_skills || [])
    ];
    const unique = [];
    collections.forEach((item) => {
        const value = (item || '').trim();
        if (value && !unique.includes(value)) {
            unique.push(value);
        }
    });
    return unique;
}

function analyzeATSProfile(profile, resumeText) {
    if (!profile || !resumeText) {
        return null;
    }
    const normalizedText = normalizeATSText(resumeText);
    const keywords = buildATSKeywordList(profile);
    if (!keywords.length) {
        return {
            score: 0,
            threshold: profile.threshold || 70,
            matchedKeywords: [],
            missingKeywords: [],
            totalKeywords: 0,
            mustHaveMissing: profile.must_have || [],
            matchedMust: [],
            focusAreas: profile.focus_areas || [],
            summary: 'No ATS keywords configured for this profession yet.',
            rawProfile: profile
        };
    }

    const matched = [];
    const missing = [];
    keywords.forEach((keyword) => {
        if (keywordMatches(normalizedText, keyword)) {
            matched.push(keyword);
        } else {
            missing.push(keyword);
        }
    });

    const mustHave = profile.must_have || [];
    const matchedMust = mustHave.filter((keyword) => matched.includes(keyword));
    const mustHaveMissing = mustHave.filter((keyword) => !matched.includes(keyword));
    const totalKeywords = keywords.length;
    const rawScore = totalKeywords ? Math.round((matched.length / totalKeywords) * 100) : 0;
    const threshold = profile.threshold ?? 70;

    let summary;
    if (mustHaveMissing.length) {
        summary = `Add required keywords: ${mustHaveMissing.join(', ')}.`;
    } else if (rawScore >= threshold) {
        summary = 'Great! Your resume currently meets the ATS expectations for this role.';
    } else {
        summary = 'Consider incorporating more role-specific keywords to improve ATS alignment.';
    }

    const wordCount = resumeText.trim().length ? resumeText.trim().split(/\s+/).filter(Boolean).length : 0;

    return {
        score: Math.max(0, Math.min(100, rawScore)),
        threshold,
        matchedKeywords: matched,
        missingKeywords: missing,
        totalKeywords,
        matchedMust,
        mustHaveMissing,
        focusAreas: profile.focus_areas || [],
        summary,
        wordCount,
        characterCount: resumeText.length,
        rawProfile: profile
    };
}

function renderKeywordList(target, items, emptyText) {
    if (!target) return;
    target.innerHTML = '';
    if (!items || !items.length) {
        const li = document.createElement('li');
        li.className = 'empty';
        li.textContent = emptyText;
        target.appendChild(li);
        return;
    }
    items.forEach((item) => {
        const li = document.createElement('li');
        li.textContent = item;
        target.appendChild(li);
    });
}

function resetATSResults() {
    const resultsContainer = document.getElementById('ats-results');
    const summaryChip = document.getElementById('ats-summary-chip');
    const scoreValue = document.getElementById('ats-score-value');
    const scoreRing = document.querySelector('.ats-score-ring');
    const thresholdEl = document.getElementById('ats-score-threshold');
    const coreSummary = document.getElementById('ats-core-summary');
    const textSource = document.getElementById('ats-text-source');

    latestATSResult = null;

    if (resultsContainer) resultsContainer.classList.add('hidden');
    if (summaryChip) {
        summaryChip.classList.add('hidden');
        summaryChip.removeAttribute('data-status');
        summaryChip.textContent = '';
    }
    if (scoreValue) scoreValue.textContent = '0%';
    if (thresholdEl) thresholdEl.textContent = '';
    if (coreSummary) coreSummary.textContent = '';
    if (textSource) textSource.textContent = '';
    if (scoreRing) scoreRing.style.setProperty('--ats-score', 0);

    setATSButtonState('analyze');
}

function updateATSGuidelines(profession) {
    const guidelinesContainer = document.getElementById('ats-guidelines');
    if (!guidelinesContainer) return;

    if (!profession) {
        guidelinesContainer.innerHTML = '<div class="ats-guideline-chip">Select a profession to load ATS expectations.</div>';
        return;
    }

    if (!atsProfilesLoaded && atsProfilesLoadingPromise) {
        guidelinesContainer.innerHTML = '<div class="ats-guideline-chip">Loading ATS expectations…</div>';
        return;
    }

    const profile = getATSProfile(profession);
    if (!profile) {
        guidelinesContainer.innerHTML = '<div class="ats-guideline-chip warning">ATS keywords not available yet for this profession.</div>';
        return;
    }

    const chips = [];
    if (profile.threshold != null) {
        chips.push(`<div class="ats-guideline-chip">Target ≥ ${profile.threshold}%</div>`);
    }
    (profile.focus_areas || []).forEach((area) => {
        chips.push(`<div class="ats-guideline-chip">${area}</div>`);
    });
    if (profile.must_have && profile.must_have.length) {
        chips.push(`<div class="ats-guideline-chip highlight">Must-have keywords: ${profile.must_have.slice(0, 3).join(', ')}${profile.must_have.length > 3 ? '…' : ''}</div>`);
    }
    guidelinesContainer.innerHTML = chips.join('');
}

function renderATSResults(result, options = {}) {
    const {
        profession,
        sourceLabel = 'Manual input',
        wordCount = 0
    } = options;

    const resultsContainer = document.getElementById('ats-results');
    const summaryChip = document.getElementById('ats-summary-chip');
    const scoreValue = document.getElementById('ats-score-value');
    const scoreRing = document.querySelector('.ats-score-ring');
    const thresholdEl = document.getElementById('ats-score-threshold');
    const matchedList = document.getElementById('ats-keywords-matched');
    const missingList = document.getElementById('ats-keywords-missing');
    const coreSummary = document.getElementById('ats-core-summary');
    const textSource = document.getElementById('ats-text-source');

    if (!resultsContainer || !result) return;

    if (summaryChip) {
        summaryChip.classList.remove('hidden');
        const status = result.score >= result.threshold && !result.mustHaveMissing.length ? 'ready' : 'needs-work';
        summaryChip.setAttribute('data-status', status);
        summaryChip.textContent = status === 'ready'
            ? 'ATS Ready'
            : 'Needs improvement';
    }

    if (scoreValue) {
        scoreValue.textContent = `${result.score}%`;
    }
    if (scoreRing) {
        scoreRing.style.setProperty('--ats-score', result.score || 0);
    }
    if (thresholdEl) {
        thresholdEl.textContent = `Target: ${result.threshold}%`;
    }

    renderKeywordList(matchedList, result.matchedKeywords, 'No matches detected yet.');
    renderKeywordList(missingList, result.missingKeywords, 'You have covered every configured keyword!');

    if (coreSummary) {
        const parts = [];
        parts.push(`Score ${result.score}% vs target ${result.threshold}%.`);
        if (result.mustHaveMissing && result.mustHaveMissing.length) {
            parts.push(`Missing must-have keywords: ${result.mustHaveMissing.join(', ')}.`);
        } else {
            parts.push('All must-have keywords are covered.');
        }
        if (result.focusAreas && result.focusAreas.length) {
            parts.push(`Focus on: ${result.focusAreas.join(', ')}.`);
        }
        coreSummary.textContent = parts.join(' ');
    }
    if (textSource) {
        const wordLabel = wordCount ? `${wordCount} words` : '0 words';
        const addSuggestions = result.missingKeywords && result.missingKeywords.length
            ? `Add keywords such as ${result.missingKeywords.slice(0, 5).join(', ')}${result.missingKeywords.length > 5 ? '…' : ''}.`
            : 'Great coverage—your keyword density looks strong.';
        textSource.textContent = `${sourceLabel} • ${wordLabel}. ${addSuggestions}`;
    }

    resultsContainer.classList.remove('hidden');
}

function readFileAsText(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result || '');
        reader.onerror = () => reject(reader.error || new Error('Unknown file read error'));
        reader.readAsText(file);
    });
}

async function extractTextFromPDF(file) {
    // Try to extract text from PDF using basic text extraction
    // This is a simple approach - for production, consider using PDF.js
    try {
        const arrayBuffer = await file.arrayBuffer();
        const uint8Array = new Uint8Array(arrayBuffer);
        
        // Try UTF-8 decoding first
        let text = '';
        try {
            text = new TextDecoder('utf-8', { fatal: false }).decode(uint8Array);
        } catch (e) {
            // If UTF-8 fails, try latin1
            text = new TextDecoder('latin1', { fatal: false }).decode(uint8Array);
        }
        
        // Extract text from PDF text objects (common pattern: (text here))
        const textObjects = [];
        const textPattern = /\((.*?)\)/g;
        let match;
        while ((match = textPattern.exec(text)) !== null) {
            const extracted = match[1];
            // Filter out non-text content
            if (extracted.length > 2 && 
                /[a-zA-Z]/.test(extracted) && 
                !extracted.match(/^[\d\s\W]+$/) &&
                extracted.length < 200) { // Avoid very long strings (likely binary)
                textObjects.push(extracted);
            }
        }
        
        if (textObjects.length > 0) {
            const extractedText = textObjects.join(' ');
            if (extractedText.length > 50) {
                console.log('Extracted text from PDF text objects:', extractedText.length, 'characters');
                return extractedText;
            }
        }
        
        // Fallback: try to find readable text in streams
        const streamPattern = /stream[\s\S]{0,5000}?endstream/g;
        const streams = text.match(streamPattern) || [];
        for (const stream of streams) {
            const streamText = stream
                .replace(/stream|endstream/g, '')
                .replace(/[\x00-\x1F\x7F-\x9F]/g, ' ') // Remove control characters
                .trim();
            
            // Check if it contains readable text
            const words = streamText.split(/\s+/).filter(w => w.length > 2 && /[a-zA-Z]/.test(w));
            if (words.length > 10) {
                console.log('Extracted text from PDF stream:', streamText.length, 'characters');
                return streamText.substring(0, 10000);
            }
        }
        
        // Last resort: return raw text (may contain binary data)
        const cleanText = text
            .replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F\x7F-\x9F]/g, ' ') // Remove control chars
            .replace(/\s+/g, ' ')
            .trim();
        
        if (cleanText.length > 100) {
            console.log('Using raw PDF text (fallback):', cleanText.length, 'characters');
            return cleanText.substring(0, 10000);
        }
        
        throw new Error('No readable text found in PDF');
    } catch (error) {
        console.warn('PDF extraction error:', error);
        throw new Error('Unable to extract text from PDF file. The PDF may be image-based or encrypted.');
    }
}

async function getResumeTextForATS() {
    const resumeUpload = document.getElementById('resume-upload');
    if (resumeUpload && resumeUpload.files && resumeUpload.files[0]) {
        const file = resumeUpload.files[0];
        try {
            let text = '';
            let sourceLabel = '';
            
            if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
                // Try to extract text from PDF
                try {
                    text = await extractTextFromPDF(file);
                    sourceLabel = 'Uploaded PDF (text extraction)';
                } catch (pdfError) {
                    console.warn('PDF extraction failed, trying as text:', pdfError);
                    // Fallback: try reading as text
                    try {
                        text = await readFileAsText(file);
                        sourceLabel = 'Uploaded PDF (read as text)';
                    } catch (textError) {
                        throw new Error('Cannot read PDF file. Please ensure the PDF contains selectable text or convert it to a text-based format.');
                    }
                }
            } else {
                // For non-PDF files, read as text
                text = await readFileAsText(file);
                sourceLabel = 'Uploaded file';
            }
            
            if (text && text.trim().length > 10) {
                return { text: text.trim(), sourceLabel, fileName: file.name };
            }
            return { text: '', sourceLabel: 'Uploaded file contained no readable text' };
        } catch (error) {
            console.error('ATS file read error:', error);
            throw error; // Re-throw to be handled by caller
        }
    }

    return { text: '', sourceLabel: 'No resume uploaded' };
}

async function runATSAnalysis() {
    const runButton = document.getElementById('btn-run-ats');
    const professionSelect = document.getElementById('profession-select');
    const resumeUpload = document.getElementById('resume-upload');
    if (!professionSelect) {
        alert('Profession selection is not available. Please refresh the page.');
        return;
    }

    if (!runButton) return;

    const profession = professionSelect.value;
    if (!profession) {
        alert('Please select a target profession before running ATS screening.');
        resetATSResults();
        return;
    }

    if (!resumeUpload || !resumeUpload.files || !resumeUpload.files[0]) {
        alert('Upload your resume PDF first so we can run ATS screening.');
        resetATSResults();
        return;
    }

    try {
        setATSButtonState('loading');
        console.log('Starting ATS analysis...');

        // Load ATS profiles
        console.log('Loading ATS profiles...');
        await loadATSProfiles();
        console.log('ATS profiles loaded:', Object.keys(atsProfiles));
        
        const profile = getATSProfile(profession);
        if (!profile) {
            alert('ATS data for this profession is not configured yet.');
            resetATSResults();
            return;
        }
        console.log('Profile found for profession:', profession);

        // Extract text from resume
        console.log('Extracting text from resume...');
        let textResult;
        try {
            textResult = await getResumeTextForATS();
        } catch (fileError) {
            console.error('File read error:', fileError);
            alert(fileError.message || 'Cannot read the uploaded file. Please ensure it is a valid PDF with selectable text.');
            resetATSResults();
            return;
        }
        
        const { text, sourceLabel } = textResult;
        console.log('Text extracted:', { length: text?.length || 0, sourceLabel });
        
        if (!text || !text.trim().length || text.trim().length < 10) {
            alert('We could not read any text from the uploaded file. Please ensure:\n1. The PDF contains selectable text (not just images)\n2. The file is not corrupted\n3. Try converting the PDF to a text-based format');
            resetATSResults();
            return;
        }

        // Analyze the resume
        console.log('Analyzing resume text...');
        const analysis = analyzeATSProfile(profile, text);
        if (!analysis) {
            alert('Unable to analyse the resume text. Please try again.');
            resetATSResults();
            return;
        }
        console.log('Analysis complete:', { score: analysis.score, threshold: analysis.threshold });

        analysis.profession = profession;
        analysis.timestamp = Date.now();
        analysis.sourceLabel = sourceLabel;
        latestATSResult = analysis;

        renderATSResults(analysis, {
            profession,
            sourceLabel,
            wordCount: analysis.wordCount
        });

        const meetsThreshold = analysis.score >= analysis.threshold;
        setATSButtonState(meetsThreshold ? 'continue' : 'retry');
        console.log('ATS analysis completed successfully');
    } catch (error) {
        console.error('ATS analysis error:', error);
        const errorMessage = error.message || 'An error occurred while running ATS screening.';
        alert(`${errorMessage}\n\nPlease check:\n1. Your internet connection\n2. The file format\n3. Try refreshing the page`);
        resetATSResults();
    }
}

function evaluateResumeScore(file, profession, atsScore) {
    let score = 72;
    if (file) {
        const sizeKB = file.size / 1024;
        score += Math.min(18, Math.round(sizeKB / 60));
        if (/pdf$/i.test(file.name || '')) score += 5;
    }
    if (profession) score += 5;
    if (typeof atsScore === 'number' && !Number.isNaN(atsScore)) {
        score = score * 0.55 + atsScore * 0.45;
    }
    return Math.max(50, Math.min(100, Math.round(score)));
}

function evaluateEssayScore(text) {
    const cleaned = (text || '').trim();
    if (!cleaned) return 0;
    const charCount = cleaned.length;
    const wordCount = cleaned.split(/\s+/).filter(Boolean).length;
    let score = Math.min(100, Math.round((charCount / 750) * 100));
    score += Math.min(10, Math.round(wordCount / 80));
    return Math.max(55, Math.min(100, score));
}

function showEssayEvaluationResult(result, essayText) {
    console.log('Showing essay evaluation result:', result);
    
    // Create or get evaluation modal/container
    let evalContainer = document.getElementById('essay-evaluation-container');
    if (!evalContainer) {
        evalContainer = document.createElement('div');
        evalContainer.id = 'essay-evaluation-container';
        evalContainer.className = 'essay-evaluation-container';
        
        const essayPage = document.getElementById('page-essay');
        if (essayPage) {
            const assessmentCard = essayPage.querySelector('.assessment-card-modern');
            if (assessmentCard && assessmentCard.parentNode) {
                assessmentCard.parentNode.insertBefore(evalContainer, assessmentCard.nextSibling);
            } else {
                const form = document.getElementById('essay-form');
                if (form && form.parentNode) {
                    form.parentNode.insertBefore(evalContainer, form.nextSibling);
                } else {
                    essayPage.appendChild(evalContainer);
                }
            }
        }
    }
    
    const words = essayText.trim() ? essayText.trim().split(/\s+/).filter(Boolean).length : 0;
    const passed = result.passed !== false;
    
    evalContainer.innerHTML = `
        <div class="essay-evaluation-card">
            <div class="evaluation-header">
                <h3>AI Evaluation Results</h3>
                <div class="evaluation-score ${passed ? 'passed' : 'failed'}">
                    <span class="score-value">${result.score}/100</span>
                    <span class="score-label">${passed ? 'Passed' : 'Needs Improvement'}</span>
                </div>
            </div>
            
            <div class="evaluation-feedback">
                <div class="feedback-section">
                    <h4>Overall Feedback</h4>
                    <p class="feedback-text">${result.feedback || 'Your essay has been evaluated.'}</p>
                </div>
                
                ${result.strengths && result.strengths.length > 0 ? `
                <div class="feedback-section strengths">
                    <h4>✓ Strengths</h4>
                    <ul class="feedback-list">
                        ${result.strengths.map(s => `<li>${s}</li>`).join('')}
                    </ul>
                </div>
                ` : ''}
                
                ${result.improvements && result.improvements.length > 0 ? `
                <div class="feedback-section improvements">
                    <h4>💡 Areas for Improvement</h4>
                    <ul class="feedback-list">
                        ${result.improvements.map(i => `<li>${i}</li>`).join('')}
                    </ul>
                </div>
                ` : ''}
                
                <div class="evaluation-stats">
                    <div class="stat-item">
                        <span class="stat-label">Word Count:</span>
                        <span class="stat-value">${result.wordCount || words}</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-label">Character Count:</span>
                        <span class="stat-value">${result.charCount || essayText.length}</span>
                    </div>
                </div>
            </div>
            
            <div class="evaluation-actions">
                ${passed ? `
                    <button id="btn-continue-essay" class="btn-assessment btn-success">Continue to Next Stage</button>
                    <button id="btn-revise-essay" class="btn-assessment btn-secondary">Revise Essay</button>
                ` : `
                    <button id="btn-revise-essay" class="btn-assessment btn-primary">Revise Essay</button>
                    <button id="btn-continue-essay-anyway" class="btn-assessment btn-secondary">Continue Anyway</button>
                `}
            </div>
        </div>
    `;
    
    evalContainer.classList.remove('hidden');
    
    // Add event listeners
    const btnContinue = document.getElementById('btn-continue-essay');
    if (btnContinue) {
        btnContinue.addEventListener('click', () => {
            const summary = `AI Score: ${result.score}/100. ${result.feedback || ''} ${words} words.`;
            handleStageResult(true, 'essay', {
                score: result.score,
                summary: summary
            });
        });
    }
    
    const btnContinueAnyway = document.getElementById('btn-continue-essay-anyway');
    if (btnContinueAnyway) {
        btnContinueAnyway.addEventListener('click', () => {
            const summary = `AI Score: ${result.score}/100. ${result.feedback || ''} ${words} words.`;
            handleStageResult(true, 'essay', {
                score: result.score,
                summary: summary
            });
        });
    }
    
    const btnRevise = document.getElementById('btn-revise-essay');
    if (btnRevise) {
        btnRevise.addEventListener('click', () => {
            evalContainer.classList.add('hidden');
            const essayInput = document.getElementById('essay-q1');
            if (essayInput) {
                essayInput.focus();
                essayInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        });
    }
    
    // Scroll to evaluation
    evalContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function showPsychologyEvaluationResult(result) {
    console.log('Showing psychology evaluation result:', result);
    
    // Create or get evaluation container
    let evalContainer = document.getElementById('psychology-evaluation-container');
    if (!evalContainer) {
        evalContainer = document.createElement('div');
        evalContainer.id = 'psychology-evaluation-container';
        evalContainer.className = 'essay-evaluation-container';
        
        const psychologyPage = document.getElementById('page-psychology');
        if (psychologyPage) {
            const assessmentCard = psychologyPage.querySelector('.assessment-card-modern');
            if (assessmentCard && assessmentCard.parentNode) {
                assessmentCard.parentNode.insertBefore(evalContainer, assessmentCard.nextSibling);
            } else {
                const form = document.getElementById('psychology-form');
                if (form && form.parentNode) {
                    form.parentNode.insertBefore(evalContainer, form.nextSibling);
                } else {
                    psychologyPage.appendChild(evalContainer);
                }
            }
        }
    }
    
    const passed = result.passed !== false;
    
    evalContainer.innerHTML = `
        <div class="essay-evaluation-card">
            <div class="evaluation-header">
                <h3>Psychology Assessment Results</h3>
                <div class="evaluation-score ${passed ? 'passed' : 'failed'}">
                    <span class="score-value">${result.score}/100</span>
                    <span class="score-label">${passed ? 'Passed' : 'Needs Improvement'}</span>
                </div>
            </div>
            
            <div class="evaluation-feedback">
                <div class="feedback-section">
                    <h4>Overall Feedback</h4>
                    <p class="feedback-text">${result.feedback || 'Your psychology assessment has been evaluated.'}</p>
                </div>
                
                <div class="feedback-section">
                    <h4>Detailed Results</h4>
                    <div class="psychology-results-list">
                        ${result.results.map((r, index) => `
                            <div class="psychology-result-item ${r.isGoodAnswer ? 'good' : ''}">
                                <div class="result-question-header">
                                    <span class="result-question-number">Question ${index + 1}</span>
                                    <span class="result-question-score">${r.score}/100</span>
                                </div>
                                <div class="result-question-text">${r.question}</div>
                                <div class="result-answer">
                                    <strong>Your Answer:</strong> ${r.userAnswer}
                                </div>
                                <div class="result-feedback">
                                    <strong>Feedback:</strong> ${r.feedback}
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
                
                <div class="evaluation-stats">
                    <div class="stat-item">
                        <span class="stat-label">Total Score:</span>
                        <span class="stat-value">${result.totalScore}/${result.maxScore}</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-label">Average Score:</span>
                        <span class="stat-value">${result.score}/100</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-label">Questions Answered:</span>
                        <span class="stat-value">${result.totalQuestions}</span>
                    </div>
                </div>
            </div>
            
            <div class="evaluation-actions">
                ${passed ? `
                    <button id="btn-continue-psychology" class="btn-assessment btn-success">Continue to Next Stage</button>
                    <button id="btn-review-psychology" class="btn-assessment btn-secondary">Review Answers</button>
                ` : `
                    <button id="btn-review-psychology" class="btn-assessment btn-primary">Review Answers</button>
                    <button id="btn-continue-psychology-anyway" class="btn-assessment btn-secondary">Continue Anyway</button>
                `}
            </div>
        </div>
    `;
    
    evalContainer.classList.remove('hidden');
    
    // Add event listeners
    const btnContinue = document.getElementById('btn-continue-psychology');
    if (btnContinue) {
        btnContinue.addEventListener('click', () => {
            const summary = `Psychology Score: ${result.score}/100. ${result.feedback || ''}`;
            handleStageResult(true, 'psychology', {
                score: result.score,
                summary: summary
            });
        });
    }
    
    const btnContinueAnyway = document.getElementById('btn-continue-psychology-anyway');
    if (btnContinueAnyway) {
        btnContinueAnyway.addEventListener('click', () => {
            const summary = `Psychology Score: ${result.score}/100. ${result.feedback || ''}`;
            handleStageResult(true, 'psychology', {
                score: result.score,
                summary: summary
            });
        });
    }
    
    const btnReview = document.getElementById('btn-review-psychology');
    if (btnReview) {
        btnReview.addEventListener('click', () => {
            evalContainer.classList.add('hidden');
            const form = document.getElementById('psychology-form');
            if (form) {
                form.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    }
    
    // Scroll to evaluation
    evalContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function evaluatePsychologyScore(form) {
    if (!form) return 0;
    const weights = { a: 100, b: 90, c: 80, d: 95 };
    const selections = Array.from(form.querySelectorAll('input[type="radio"]:checked'));
    if (!selections.length) return 0;
    const total = selections.reduce((sum, input) => sum + (weights[input.value] || 80), 0);
    return Math.round(total / selections.length);
}

function evaluateChatScore() {
    const messages = document.querySelectorAll('.chat-bubble.user');
    if (!messages.length) return 0;
    const uniquePrompts = new Set(Array.from(messages).map(msg => msg.textContent.trim().toLowerCase())).size;
    const base = 60 + messages.length * 10 + uniquePrompts * 5;
    return Math.min(100, Math.round(base));
}


function escapeHtml(str = '') {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getDefaultStageResults() {
    return STAGE_ORDER.reduce((acc, stage) => {
        acc[stage.key] = {
            status: 'pending',
            score: null,
            outOf: 100,
            displayScore: '--/100',
            summary: 'Not started',
            updatedAt: null
        };
        return acc;
    }, {});
}

function defaultUserStats() {
    return {
        completedStages: 0,
        totalStages: STAGE_ORDER.length,
        progressPercent: 0,
        latestScore: null,
        updatedAt: null,
        stageResults: getDefaultStageResults()
    };
}

function getStageInfo(stageKey) {
    return STAGE_ORDER.find(stage => stage.key === stageKey);
}

function sanitizeStats(stats) {
    const sanitized = { ...defaultUserStats(), ...stats };
    sanitized.completedStages = Math.min(Math.max(sanitized.completedStages || 0, 0), STAGE_ORDER.length);
    sanitized.totalStages = STAGE_ORDER.length;
    sanitized.progressPercent = Math.min(Math.max(
        sanitized.progressPercent != null ? sanitized.progressPercent : Math.round((sanitized.completedStages / STAGE_ORDER.length) * 100),
        0
    ), 100);
    sanitized.nextStageIndex = sanitized.completedStages >= STAGE_ORDER.length ? STAGE_ORDER.length : sanitized.completedStages;
    return sanitized;
}

function getUserStats() {
    try {
            const key = getUserStatsKey();
        let raw = localStorage.getItem(key);
        if (!raw) {
            ensureUserStats();
            raw = localStorage.getItem(key);
        }
        if (raw) {
            const parsed = JSON.parse(raw);
            return sanitizeStats(parsed);
        }
    } catch (error) {
        console.warn('Failed to parse stored user stats:', error);
    }
    return defaultUserStats();
}

function saveUserStats(stats) {
    try {
            const key = getUserStatsKey();
        localStorage.setItem(key, JSON.stringify(sanitizeStats(stats)));
    } catch (error) {
        console.warn('Failed to save user stats:', error);
    }
}

function updateUserStats(stageKey, { passed = false, latestScore, stageDetails = {} } = {}) {
    const stats = getUserStats();
    const defaults = getDefaultStageResults();
    stats.stageResults = { ...defaults, ...(stats.stageResults || {}) };
    const stageInfo = { ...defaults[stageKey], ...(stats.stageResults[stageKey] || {}) };

    stageInfo.status = passed ? 'passed' : 'failed';
    stageInfo.updatedAt = Date.now();

    const applyScore = (value, options = {}) => {
        if (value == null) return;
        const outOf = options.outOf ?? stageInfo.outOf ?? 100;
        const formatted = formatScoreForDisplay(value);
        stageInfo.score = formatted.numeric;
        stageInfo.outOf = outOf;
        stageInfo.displayScore = options.display || `${formatted.numeric}/${outOf}`;
    };

    if (stageDetails.score != null) {
        applyScore(stageDetails.score, stageDetails);
    } else if (latestScore && latestScore.value != null) {
        applyScore(latestScore.value, latestScore);
    }

    if (stageDetails.summary) {
        stageInfo.summary = stageDetails.summary;
    } else if (!stageInfo.summary || stageInfo.summary === 'Not started') {
        stageInfo.summary = passed ? 'Completed successfully.' : 'Requires attention.';
    }

    stats.stageResults[stageKey] = stageInfo;

    stats.completedStages = Object.values(stats.stageResults).filter(stage => stage && stage.status === 'passed').length;
    stats.totalStages = STAGE_ORDER.length;
    stats.progressPercent = Math.round((stats.completedStages / stats.totalStages) * 100);
    stats.latestStage = stageKey;
    stats.latestStageTitle = getStageInfo(stageKey)?.title || 'Assessment';

    if (latestScore && latestScore.value != null) {
        const formatted = formatScoreForDisplay(latestScore.value);
        stats.latestScore = {
            value: formatted.numeric,
            display: latestScore.display || formatted.display,
            outOf: latestScore.outOf || 100,
            passed: latestScore.passed ?? passed,
            status: latestScore.status || ((latestScore.passed ?? passed) ? 'Passed' : 'Needs review'),
            stageKey,
            stageTitle: getStageInfo(stageKey)?.title || 'Assessment'
        };
    } else if (stageInfo.score != null) {
        stats.latestScore = {
            value: stageInfo.score,
            display: stageInfo.displayScore,
            outOf: stageInfo.outOf || 100,
            passed,
            status: passed ? 'Passed' : 'Needs review',
            stageKey,
            stageTitle: getStageInfo(stageKey)?.title || 'Assessment'
        };
    }

    stats.updatedAt = Date.now();
    stats.nextStageIndex = Math.min(stats.completedStages, stats.totalStages);

    saveUserStats(stats);
    return stats;
}

function getNextStageDetails(stats) {
    const sanitized = sanitizeStats(stats);
    const totalStages = STAGE_ORDER.length;
    const completed = Math.min(sanitized.completedStages, totalStages);

    if (completed >= totalStages) {
        return {
            title: 'All stages completed',
            status: 'Great job! You can review your results or restart any stage.',
            summary: 'You have completed every step. Download your certificate or revisit any stage for practice.',
            actionLabel: 'Review Results',
            stageNumber: totalStages,
            completed: true
        };
    }

    const stageInfo = STAGE_ORDER[completed];
    const stageResult = sanitized.stageResults ? sanitized.stageResults[stageInfo.key] : null;
    const needsRetry = stageResult && stageResult.status === 'failed';
    const statusText = needsRetry ? 'Retry required' : 'Ready to continue';
    const summaryText = stageResult && stageResult.summary && stageResult.summary !== 'Not started'
        ? stageResult.summary
        : needsRetry
            ? 'Your previous attempt needs improvement. Revise and try again.'
            : 'Continue to the next stage to keep your momentum going.';

    return {
        title: stageInfo.title,
        status: statusText,
        summary: summaryText,
        actionLabel: needsRetry ? 'Retry Stage' : 'Continue',
        stageNumber: completed + 1,
        completed: false
    };
}

function formatScoreForDisplay(score) {
    if (score == null) {
        return { numeric: null, display: '--/100' };
    }
    const numeric = score <= 10 ? Math.round((score / 10) * 100) : Math.round(score);
    return { numeric, display: `${numeric}/100` };
}

// DOM Elements - will be initialized on DOMContentLoaded
let elements = {};

// ===== i18n =====
const i18nStore = { dicts: {}, loaded: { en: false, th: false } };

const i18nFallback = {
    en: {
        auth_login_signup: "Sign up / Log in",
        auth_logout: "Logout",
        menu_profile: "Profile",
        menu_settings: "Settings",
        menu_dashboard: "Dashboard",
        hero_title: "Welcome to TryHire.AI",
        hero_subtitle: "Your ultimate job readiness assessment platform. Experience a comprehensive 5-stage evaluation process designed to test your professional skills and prepare you for real-world challenges.",
        hero_begin: "Begin Assessment",
        features_title: "Assessment Stages",
        features_subtitle: "Comprehensive evaluation covering all aspects of professional readiness",
        cta_title: "Ready to Prove Your Skills?",
        cta_subtitle: "Start your assessment today and discover where you stand in the professional world",
        cta_button: "Start Now",
        login_title: "Welcome to TryHire.AI",
        login_subtitle: "Sign in to start your professional assessment journey",
        tab_sign_in: "Sign In",
        tab_sign_up: "Sign Up",
        label_email: "Email Address:",
        label_password: "Password:",
        label_first_name: "First Name:",
        label_last_name: "Last Name:",
        label_confirm_password: "Confirm Password:",
        btn_cancel: "Cancel",
        btn_sign_in: "Sign In",
        btn_create_account: "Create Account",
        ph_email: "Enter your email address",
        ph_password: "Enter your password",
        ph_first_name: "Enter your first name",
        ph_last_name: "Enter your last name",
        ph_password_create: "Create a strong password",
        ph_password_confirm: "Confirm your password",
        contact_title: "Contact Us",
        contact_subtitle: "Have a question? Want to talk to someone on our team? We'd love to hear from you.",
        contact_name_label: "Your name",
        contact_email_label: "Your email",
        contact_message_label: "Your message",
        contact_send: "Send Message",
        contact_success: "Message sent! We'll reply soon.",
        contact_name_ph: "Your name",
        contact_email_ph: "you@example.com",
        contact_message_ph: "How can we help?",
        contact_address_label: "Address",
        contact_address_value: "Ezekia Papaioannou, 14\nFlat/Office 101, 1075, Nicosia, Cyprus",
        contact_phone_label: "Phone",
        back: "Back",
        next: "Next",
        start_now: "Start Now"
    },
    th: {
        auth_login_signup: "สมัครสมาชิก / เข้าสู่ระบบ",
        auth_logout: "ออกจากระบบ",
        menu_profile: "โปรไฟล์",
        menu_settings: "การตั้งค่า",
        menu_dashboard: "แดชบอร์ด",
        hero_title: "ยินดีต้อนรับสู่ TryHire.AI",
        hero_subtitle: "แพลตฟอร์มประเมินความพร้อมในการทำงานอย่างครบวงจร ผ่าน 5 ด่าน เพื่อทดสอบทักษะและเตรียมคุณสู่โลกการทำงานจริง",
        hero_begin: "เริ่มการประเมิน",
        features_title: "ด่านการประเมิน",
        features_subtitle: "การประเมินที่ครอบคลุมทุกมิติของความพร้อมในการทำงาน",
        cta_title: "พร้อมพิสูจน์ความสามารถของคุณหรือยัง?",
        cta_subtitle: "เริ่มการประเมินวันนี้และค้นหาศักยภาพของคุณ",
        cta_button: "เริ่มเลย",
        login_title: "ยินดีต้อนรับสู่ TryHire.AI",
        login_subtitle: "เข้าสู่ระบบเพื่อเริ่มต้นการเดินทางสู่การประเมินอาชีพ",
        tab_sign_in: "เข้าสู่ระบบ",
        tab_sign_up: "สมัครสมาชิก",
        label_email: "อีเมล:",
        label_password: "รหัสผ่าน:",
        label_first_name: "ชื่อ:",
        label_last_name: "นามสกุล:",
        label_confirm_password: "ยืนยันรหัสผ่าน:",
        btn_cancel: "ยกเลิก",
        btn_sign_in: "เข้าสู่ระบบ",
        btn_create_account: "สร้างบัญชี",
        ph_email: "กรอกอีเมลของคุณ",
        ph_password: "กรอกรหัสผ่านของคุณ",
        ph_first_name: "กรอกชื่อของคุณ",
        ph_last_name: "กรอกนามสกุลของคุณ",
        ph_password_create: "สร้างรหัสผ่านที่รัดกุม",
        ph_password_confirm: "ยืนยันรหัสผ่านของคุณ",
        contact_title: "ติดต่อเรา",
        contact_subtitle: "มีคำถามหรือต้องการพูดคุยกับทีมของเราไหม? เรายินดีรับฟังทุกข้อความจากคุณ",
        contact_name_label: "ชื่อของคุณ",
        contact_email_label: "อีเมลของคุณ",
        contact_message_label: "ข้อความของคุณ",
        contact_send: "ส่งข้อความ",
        contact_success: "ส่งข้อความเรียบร้อย! เราจะติดต่อกลับโดยเร็ว",
        contact_name_ph: "ชื่อของคุณ",
        contact_email_ph: "you@example.com",
        contact_message_ph: "เราช่วยอะไรได้บ้าง?",
        contact_address_label: "ที่อยู่",
        contact_address_value: "Ezekia Papaioannou, 14\nFlat/Office 101, 1075, Nicosia, Cyprus",
        contact_phone_label: "โทรศัพท์",
        back: "ย้อนกลับ",
        next: "ถัดไป",
        start_now: "เริ่มเลย"
    }
};

async function loadI18n(lang) {
    // Try external file first
    try {
        const res = await fetch(`/data/i18n-${lang}.json`, { cache: 'no-store' });
        if (res.ok) {
            const dict = await res.json();
            i18nStore.dicts[lang] = dict;
            i18nStore.loaded[lang] = true;
            return dict;
        }
    } catch (_) {}
    // Fallback to inline
    i18nStore.dicts[lang] = i18nFallback[lang];
    i18nStore.loaded[lang] = true;
    return i18nStore.dicts[lang];
}

async function setLanguage(lang) {
    const dict = i18nStore.loaded[lang] ? i18nStore.dicts[lang] : await loadI18n(lang);
    document.documentElement.setAttribute('lang', lang === 'th' ? 'th' : 'en');
    // text
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (dict && dict[key] !== undefined) el.textContent = dict[key];
    });
    // placeholders
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
        const key = el.getAttribute('data-i18n-placeholder');
        if (dict && dict[key] !== undefined) el.setAttribute('placeholder', dict[key]);
    });
    // toggle visual state
    localStorage.setItem('lang', lang);
}

function toggleLanguage() {
    const current = localStorage.getItem('lang') || 'en';
    const next = current === 'en' ? 'th' : 'en';
    setLanguage(next);
}

// Get selected profession from resume stage
function getSelectedProfession() {
    // Try to get from localStorage first (saved from resume stage)
    const savedProfession = localStorage.getItem('selectedProfession');
    if (savedProfession) {
        return savedProfession;
    }
    
    // Fallback: try to get from profession select element
    const professionSelect = document.getElementById('profession-select');
    if (professionSelect && professionSelect.value) {
        return professionSelect.value;
    }
    
    return '';
}

// Save selected profession
function saveSelectedProfession(profession) {
    if (profession) {
        localStorage.setItem('selectedProfession', profession);
        console.log('Saved profession:', profession);
    }
}

// Load questions from API
async function loadQuestions() {
    try {
        const profession = getSelectedProfession();
        const url = profession 
            ? `/api/quiz/questions?profession=${encodeURIComponent(profession)}`
            : '/api/quiz/questions';
        
        console.log('Loading questions for profession:', profession || 'default');
        const response = await fetch(url);
        if (response.ok) {
            const data = await response.json();
            // Handle both old format (array) and new format (object with profession keys)
            if (Array.isArray(data)) {
                quizQuestions = data;
            } else if (typeof data === 'object' && profession && data[profession]) {
                quizQuestions = data[profession];
            } else if (typeof data === 'object') {
                // Get first profession's questions as fallback
                const firstProfession = Object.keys(data)[0];
                quizQuestions = data[firstProfession] || [];
            } else {
                quizQuestions = [];
            }
            console.log(`Loaded ${quizQuestions.length} questions from API for profession: ${profession || 'default'}`);
        } else {
            console.warn('Failed to load questions from API');
            quizQuestions = [];
        }
    } catch (error) {
        console.error('Error loading questions:', error);
        quizQuestions = [];
    }
}

// Initialize DOM elements
function initializeElements() {
    elements = {
        home: document.getElementById('page-home'),
        resume: document.getElementById('page-resume'),
        quiz: document.getElementById('page-quiz'),
        results: document.getElementById('page-results'),
        essay: document.getElementById('page-essay'),
        psychology: document.getElementById('page-psychology'),
        chat: document.getElementById('page-chat'),
        success: document.getElementById('page-success'),
        failure: document.getElementById('page-failure'),
        stageNavigator: document.getElementById('stage-navigator'),
        stageSteps: document.querySelectorAll('.stage-step'),
        beginChallenge: document.getElementById('btn-begin-challenge'),
        beginChallengeBottom: document.getElementById('btn-begin-challenge-bottom'),
        loginBtn: document.getElementById('login-btn'),
        getStartedBtn: document.getElementById('get-started-btn'),
        logoutBtn: document.getElementById('logout-btn'),
        userMenu: document.getElementById('user-menu'),
        userAvatarBtn: document.getElementById('user-avatar-btn'),
        userDropdown: document.getElementById('user-dropdown'),
        menuProfile: document.getElementById('menu-profile'),
        menuDashboard: document.getElementById('menu-dashboard'),
        contactModal: document.getElementById('contact-modal'),
        contactModalForm: document.getElementById('contact-modal-form'),
        contactModalClose: document.getElementById('contact-modal-close'),
        menuLogout: document.getElementById('menu-logout'),
        dropdownUsername: document.getElementById('dropdown-username'),
        dropdownUseremail: document.getElementById('dropdown-useremail'),
        quizForm: document.getElementById('quiz-form'),
        quizPrev: document.getElementById('btn-quiz-prev'),
        quizTimerDisplay: document.getElementById('quiz-timer-display'),
        nextEssay: document.getElementById('btn-next-essay'),
        redoQuiz: document.getElementById('btn-redo-quiz'),
        essayPass: document.getElementById('btn-essay-pass'),
        essayFail: document.getElementById('btn-essay-fail'),
        essayPrev: document.getElementById('btn-essay-prev'),
        psychologyPass: document.getElementById('btn-psychology-pass'),
        psychologyFail: document.getElementById('btn-psychology-fail'),
        psychologyPrev: document.getElementById('btn-psychology-prev'),
        sendMessage: document.getElementById('btn-send-message'),
        chatPass: document.getElementById('btn-chat-pass'),
        chatFail: document.getElementById('btn-chat-fail'),
        chatPrev: document.getElementById('btn-chat-prev'),
        restart: document.getElementById('btn-restart'),
        home: document.getElementById('btn-home'),
        retry: document.getElementById('btn-retry'),
        homeFail: document.getElementById('btn-home-fail'),
        viewDashboard: document.getElementById('btn-view-dashboard'),
        loginModal: document.getElementById('login-modal'),
        loginForm: document.getElementById('login-form'),
        registerForm: document.getElementById('register-form'),
        modalCloseBtn: document.getElementById('modal-close-btn'),
        cancelLoginBtn: document.getElementById('cancel-login'),
        cancelRegisterBtn: document.getElementById('cancel-register'),
        loginTab: document.getElementById('login-tab'),
        registerTab: document.getElementById('register-tab'),
        loginSection: document.getElementById('login-section'),
        registerSection: document.getElementById('register-section'),
        chatWindow: document.getElementById('chat-window'),
        chatInput: document.getElementById('chat-input'),
        btnSendMessage: document.getElementById('btn-send-message')
    };
}

// Setup essay page listeners
function setupEssayPageListeners() {
    const essaySubmitBtn = document.getElementById('btn-essay-pass');
    const essayTextarea = document.getElementById('essay-q1');
    
    console.log('Setting up essay page listeners', { essaySubmitBtn: !!essaySubmitBtn, essayTextarea: !!essayTextarea });
    
    // Setup submit button
    if (essaySubmitBtn) {
        // Clone button to remove existing listeners
        const newBtn = essaySubmitBtn.cloneNode(true);
        essaySubmitBtn.parentNode.replaceChild(newBtn, essaySubmitBtn);
        
        // Add click event listener
        newBtn.addEventListener('click', async () => {
            const essayInput = document.getElementById('essay-q1');
            const essayText = essayInput ? essayInput.value : '';
            
            if (!essayText || essayText.trim().length < 500) {
                alert('Please write at least 500 characters before submitting.');
                return;
            }
            
            // Disable button and show loading
            const submitBtn = newBtn;
            const originalText = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = '⏳ AI is evaluating your essay...';
            
            try {
                const profession = getSelectedProfession();
                const promptElement = document.querySelector('.essay-prompt p');
                const prompt = promptElement ? promptElement.textContent.replace(/"/g, '').trim() : '';
                
                // Call AI evaluation API
                const response = await fetch('/api/essay/evaluate', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        essay: essayText,
                        profession: profession,
                        prompt: prompt
                    })
                });
                
                if (response.ok) {
                    const result = await response.json();
                    console.log('Essay evaluation result:', result);
                    // Show evaluation result - DO NOT call handleStageResult here
                    // User must click "Continue" button to proceed
                    showEssayEvaluationResult(result, essayText);
                } else {
                    const errorData = await response.json().catch(() => ({}));
                    console.error('Essay evaluation failed:', response.status, errorData);
                    alert('Failed to evaluate essay. Please try again.');
                    submitBtn.disabled = false;
                    submitBtn.textContent = originalText;
                }
            } catch (error) {
                console.error('Essay evaluation error:', error);
                alert('An error occurred while evaluating your essay. Please try again.');
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }
        });
        
        // Ensure button state is correct
        if (essayTextarea) {
            const count = essayTextarea.value.length;
            newBtn.disabled = count < 500;
            if (count < 500) {
                newBtn.style.opacity = '0.5';
                newBtn.style.cursor = 'not-allowed';
            } else {
                newBtn.style.opacity = '1';
                newBtn.style.cursor = 'pointer';
            }
        }
        
        console.log('Essay submit button event listener attached');
    }
    
    // Setup character counter
    const currentTextarea = document.getElementById('essay-q1');
    if (currentTextarea) {
        const charCounter = document.getElementById('essay-char-count');
        if (charCounter) {
            const updateCounter = () => {
                const textarea = document.getElementById('essay-q1');
                if (!textarea) return;
                
                const count = textarea.value.length;
                const countSpan = charCounter.querySelector('span');
                if (countSpan) {
                    countSpan.textContent = count;
                } else {
                    charCounter.textContent = `${count} characters`;
                }
                
                // Enable/disable submit button
                const submitBtn = document.getElementById('btn-essay-pass');
                if (submitBtn) {
                    submitBtn.disabled = count < 500;
                    if (count < 500) {
                        submitBtn.style.opacity = '0.5';
                        submitBtn.style.cursor = 'not-allowed';
                    } else {
                        submitBtn.style.opacity = '1';
                        submitBtn.style.cursor = 'pointer';
                    }
                }
            };
            
            // Remove old listeners by cloning
            const newTextarea = currentTextarea.cloneNode(true);
            currentTextarea.parentNode.replaceChild(newTextarea, currentTextarea);
            newTextarea.value = currentTextarea.value;
            newTextarea.addEventListener('input', updateCounter);
            updateCounter(); // Initial update
        }
    }
}

// Setup psychology page listeners
function setupPsychologyPageListeners() {
    const psychologySubmitBtn = document.getElementById('btn-psychology-pass');
    
    console.log('Setting up psychology page listeners', { psychologySubmitBtn: !!psychologySubmitBtn });
    
    if (psychologySubmitBtn) {
        // Clone button to remove existing listeners
        const newBtn = psychologySubmitBtn.cloneNode(true);
        psychologySubmitBtn.parentNode.replaceChild(newBtn, psychologySubmitBtn);
        
        // Add click event listener
        newBtn.addEventListener('click', async () => {
            const form = document.getElementById('psychology-form');
            
            // Check if form exists
            if (!form) {
                alert('Psychology assessment form not found. Please refresh the page and try again.');
                console.error('Psychology form not found in DOM');
                return;
            }
            
            const answered = form.querySelectorAll('input[type="radio"]:checked').length;
            if (answered < 3) {
                alert('Please answer all psychology questions before submitting.');
                return;
            }
            
            // Disable button and show loading
            const submitBtn = newBtn;
            const originalText = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = '⏳ Evaluating your responses...';
            
            try {
                // Collect answers - ensure they are in order
                const answers = [];
                const questionCount = form.querySelectorAll('.psychology-question').length;
                
                if (questionCount === 0) {
                    throw new Error('No psychology questions found in the form');
                }
                
                for (let i = 1; i <= questionCount; i++) {
                    const checkedInput = form.querySelector(`input[name="psych-q${i}"]:checked`);
                    if (checkedInput) {
                        answers.push(checkedInput.value);
                    } else {
                        answers.push(''); // Empty if not answered
                    }
                }
                
                console.log('Collected answers:', answers);
                console.log('Answer count:', answers.length);
                
                // Validate answers array
                if (answers.length === 0) {
                    throw new Error('No answers collected from the form');
                }
                
                const profession = getSelectedProfession();
                console.log('Selected profession:', profession);
                
                // Call psychology evaluation API
                let response;
                try {
                    response = await fetch('/api/psychology/evaluate', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            answers: answers,
                            profession: profession
                        })
                    });
                } catch (fetchError) {
                    console.error('Network error:', fetchError);
                    throw new Error(`Network error: ${fetchError.message}. Please check your internet connection and try again.`);
                }
                
                console.log('Psychology API response status:', response.status);
                
                if (response.ok) {
                    let result;
                    try {
                        result = await response.json();
                    } catch (parseError) {
                        console.error('Failed to parse response:', parseError);
                        throw new Error('Invalid response from server. Please try again.');
                    }
                    
                    console.log('Psychology evaluation result:', result);
                    
                    // Validate result
                    if (!result || typeof result !== 'object') {
                        throw new Error('Invalid response format from server');
                    }
                    
                    // Show evaluation result - DO NOT call handleStageResult here
                    // User must click "Continue" button to proceed
                    showPsychologyEvaluationResult(result);
                } else {
                    let errorData = {};
                    try {
                        errorData = await response.json();
                    } catch (parseError) {
                        console.error('Failed to parse error response:', parseError);
                        errorData = { 
                            error: `Server error (${response.status})`,
                            details: response.statusText || 'Unknown server error'
                        };
                    }
                    
                    console.error('Psychology evaluation failed:', response.status, errorData);
                    const errorMessage = errorData.error || errorData.details || `Server returned error ${response.status}`;
                    alert(`Failed to evaluate psychology assessment: ${errorMessage}. Please try again.`);
                    submitBtn.disabled = false;
                    submitBtn.textContent = originalText;
                }
            } catch (error) {
                console.error('Psychology evaluation error:', error);
                console.error('Error details:', error.message, error.stack);
                const errorMessage = error.message || 'An unexpected error occurred';
                alert(`An error occurred while evaluating your assessment: ${errorMessage}. Please try again.`);
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }
        });
        
        console.log('Psychology submit button event listener attached');
    }
    
    // Hide evaluation container when loading new questions
    const evalContainer = document.getElementById('psychology-evaluation-container');
    if (evalContainer) {
        evalContainer.classList.add('hidden');
    }
}

// Setup chat page listeners
function setupChatPageListeners() {
    const chatInput = document.getElementById('chat-input');
    const btnSendMessage = document.getElementById('btn-send-message');
    
    console.log('Setting up chat page listeners', { 
        chatInput: !!chatInput, 
        btnSendMessage: !!btnSendMessage 
    });
    
    // Setup send button
    if (btnSendMessage) {
        // Clone button to remove existing listeners
        const newBtn = btnSendMessage.cloneNode(true);
        btnSendMessage.parentNode.replaceChild(newBtn, btnSendMessage);
        
        // Add click event listener
        newBtn.addEventListener('click', () => {
            console.log('Send button clicked');
            sendChatMessage();
        });
        
        console.log('Chat send button event listener attached');
    } else {
        console.error('Send button not found');
    }
    
    // Setup input field
    if (chatInput) {
        // Remove existing listeners by cloning
        const newInput = chatInput.cloneNode(true);
        chatInput.parentNode.replaceChild(newInput, chatInput);
        
        // Enable/disable send button based on input
        newInput.addEventListener('input', () => {
            const btnSend = document.getElementById('btn-send-message');
            if (btnSend) {
                btnSend.disabled = newInput.value.trim().length === 0;
            }
        });
        
        // Handle Enter key
        newInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                const btnSend = document.getElementById('btn-send-message');
                if (btnSend && !btnSend.disabled) {
                    btnSend.click();
                }
            }
        });
        
        // Initial state
        const btnSend = document.getElementById('btn-send-message');
        if (btnSend) {
            btnSend.disabled = newInput.value.trim().length === 0;
        }
        
        console.log('Chat input event listeners attached');
    } else {
        console.error('Chat input not found');
    }
    
    // Reset chat question index when entering chat page
    chatQuestionIndex = 0;
}

// Show specific page - SIMPLIFIED
function setupResumePageListeners() {
    const professionSelectElement = document.getElementById('profession-select');
    const btnRunATS = document.getElementById('btn-run-ats');
    
    console.log('Setting up resume page listeners', { btnRunATS: !!btnRunATS, professionSelect: !!professionSelectElement });
    
    // Remove existing listeners to avoid duplicates
    if (btnRunATS) {
        // Clone button to remove all existing event listeners
        const newBtn = btnRunATS.cloneNode(true);
        btnRunATS.parentNode.replaceChild(newBtn, btnRunATS);
        
        // Add click event listener
        newBtn.addEventListener('click', handleATSButtonClick);
        
        // Ensure button is enabled and visible
        newBtn.disabled = false;
        newBtn.style.pointerEvents = 'auto';
        newBtn.style.cursor = 'pointer';
        newBtn.style.opacity = '1';
        
        // Set initial state
        setATSButtonState('analyze');
        
        console.log('Submit button event listener attached', {
            id: newBtn.id,
            disabled: newBtn.disabled,
            text: newBtn.textContent
        });
    } else {
        console.error('Submit button (btn-run-ats) not found in DOM');
    }
    
    if (professionSelectElement) {
        // Save profession when selected
        if (professionSelectElement.value) {
            saveSelectedProfession(professionSelectElement.value);
        }
        
        professionSelectElement.addEventListener('change', () => {
            const profession = professionSelectElement.value;
            saveSelectedProfession(profession);
            latestATSResult = null;
            resetATSResults();
            updateATSGuidelines(profession);
        });
    }
    
    updateATSGuidelines(professionSelectElement ? professionSelectElement.value : '');
}

function showPage(pageId) {
    const pages = ['home', 'resume', 'quiz', 'results', 'essay', 'psychology', 'chat', 'success', 'failure', 'account', 'register'];
    
    // Hide all pages
    pages.forEach(page => {
        const element = document.getElementById(`page-${page}`);
        if (element) element.classList.add('hidden');
    });
    
    // Show target page
    const targetPage = document.getElementById(`page-${pageId}`);
    if (targetPage) {
        targetPage.classList.remove('hidden');
        
        // Setup page-specific listeners and load content
        if (pageId === 'resume') {
            setTimeout(() => {
                setupResumePageListeners();
            }, 50);
        } else if (pageId === 'essay') {
            setTimeout(() => {
                loadEssayPrompt();
                setupEssayPageListeners();
            }, 100);
        } else if (pageId === 'psychology') {
            setTimeout(() => {
                loadPsychologyQuestions();
                setupPsychologyPageListeners();
            }, 100);
        } else if (pageId === 'chat') {
            setTimeout(() => {
                loadChatPrompts();
            }, 100);
        }
        
        // Optional animation if available
        if (window.pageTransitions) {
            setTimeout(() => {
                window.pageTransitions.animatePageEnter(targetPage);
            }, 10);
        }
    }
    
    document.body.className = pageId === 'home' ? 'on-home' : '';
    updateStageNavigator();
    updateNavActive(pageId);
}

// Update navigation active state
function updateNavActive(pageId) {
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.classList.remove('active');
    });
    // Navigation active state is handled per page if needed
}

// Update stage navigator (disabled - navigator removed)
function updateStageNavigator() {
    // Stage navigator has been removed
    return;
}

// Start challenge
function startChallenge() {
    if (!isLoggedIn) {
        showLoginModal();
        return;
    }
    currentStage = 1;
    goToStage(1);
}

// Load essay prompt based on profession
async function loadEssayPrompt() {
    try {
        const profession = getSelectedProfession();
        if (!profession) return;
        
        const url = `/api/content/essay/prompt?profession=${encodeURIComponent(profession)}`;
        const response = await fetch(url);
        if (response.ok) {
            const data = await response.json();
            const promptElement = document.querySelector('.essay-prompt p');
            if (promptElement && data.prompt) {
                promptElement.textContent = `"${data.prompt}"`;
            }
            // Update min characters if needed
            if (data.minCharacters) {
                const charCounter = document.getElementById('essay-char-count');
                if (charCounter) {
                    const minChars = data.minCharacters;
                    // Update validation logic if needed
                }
            }
        }
        
        // Hide evaluation container when loading new prompt
        const evalContainer = document.getElementById('essay-evaluation-container');
        if (evalContainer) {
            evalContainer.classList.add('hidden');
        }
    } catch (error) {
        console.error('Failed to load essay prompt:', error);
    }
}

// Load psychology questions based on profession
async function loadPsychologyQuestions() {
    try {
        const profession = getSelectedProfession();
        if (!profession) return;
        
        const url = `/api/content/psychology/questions?profession=${encodeURIComponent(profession)}`;
        const response = await fetch(url);
        if (response.ok) {
            const questions = await response.json();
            const form = document.getElementById('psychology-form');
            if (!form || !questions.length) return;
            
            // Clear existing questions
            const existingQuestions = form.querySelectorAll('.psychology-question');
            existingQuestions.forEach(q => q.remove());
            
            // Add new questions
            questions.forEach((q, index) => {
                const questionDiv = document.createElement('div');
                questionDiv.className = 'psychology-question';
                questionDiv.innerHTML = `
                    <div class="question-header">
                        <span class="question-number">${index + 1}</span>
                        <label class="question-label">${q.question}</label>
                    </div>
                    <div class="question-options">
                        ${q.options.map((option, optIndex) => `
                            <label class="option-item">
                                <input type="radio" name="psych-q${index + 1}" value="${String.fromCharCode(97 + optIndex)}">
                                <span class="option-text">${option}</span>
                            </label>
                        `).join('')}
                    </div>
                `;
                form.insertBefore(questionDiv, form.querySelector('.assessment-actions'));
            });
        }
        
        // Hide evaluation container when loading new questions
        const evalContainer = document.getElementById('psychology-evaluation-container');
        if (evalContainer) {
            evalContainer.classList.add('hidden');
        }
    } catch (error) {
        console.error('Failed to load psychology questions:', error);
    }
}

// Load chat prompts based on profession
async function loadChatPrompts() {
    try {
        const profession = getSelectedProfession();
        if (!profession) return;
        
        const url = `/api/content/chat/prompts?profession=${encodeURIComponent(profession)}`;
        const response = await fetch(url);
        if (response.ok) {
            const data = await response.json();
            const chatWindow = document.getElementById('chat-window');
            if (chatWindow && data.initialMessage) {
                // Clear all messages
                chatWindow.innerHTML = '';
                // Add initial message
                const initialBubble = document.createElement('div');
                initialBubble.className = 'chat-bubble bot-bubble';
                initialBubble.innerHTML = `
                    <div class="chat-avatar">AI</div>
                    <div class="chat-content">
                        <p>${data.initialMessage}</p>
                    </div>
                `;
                chatWindow.appendChild(initialBubble);
            }
            // Store questions for later use and reset index
            window.chatQuestions = data.questions || [];
            chatQuestionIndex = 0;
        }
    } catch (error) {
        console.error('Failed to load chat prompts:', error);
    }
}

// Go to specific stage
function goToStage(stage) {
    currentStage = stage;
    switch(stage) {
        case 1: 
            showPage('resume'); 
            break;
        case 2: 
            showPage('quiz'); 
            startQuiz(); 
            break;
        case 3: 
            showPage('essay'); 
            break;
        case 4: 
            showPage('psychology'); 
            break;
        case 5: 
            showPage('chat'); 
            setupChatPageListeners();
            loadChatPrompts();
            break;
    }
    updateStageNavigator();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Handle stage result - SIMPLE VERSION
function handleStageResult(passed, stage, options = {}) {
    if (!isLoggedIn) {
        showAccountPage();
        return;
    }

    const stageIndex = STAGE_ORDER.findIndex(s => s.key === stage);
    const summaryText = options.summary || (passed ? 'Completed successfully.' : 'Requires attention.');

    updateUserStats(stage, {
        passed,
        latestScore: options.latestScore,
        stageDetails: {
            score: options.score,
            outOf: options.outOf,
            display: options.display,
            summary: summaryText
        }
    });

    if (passed) {
        if (stage === 'chat') {
            showPage('success');
        } else {
            const nextStage = stageIndex >= 0 ? Math.min(STAGE_ORDER.length, stageIndex + 2) : currentStage + 1;
            currentStage = nextStage;
            goToStage(currentStage);
        }
    } else {
        showPage('failure');
    }
}

// Quiz functions
async function startQuiz() {
    timeRemaining = 600;
    quizAnswers = {};
    currentQuestion = 0;
    await loadQuestions();
    displayQuizQuestions();
    startQuizTimer();
}

function displayQuizQuestions() {
    const container = document.getElementById('quiz-questions-container');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (!quizQuestions.length) {
        container.innerHTML = '<div class="question-card"><p><strong>Questions not available.</strong> Please contact the administrator.</p></div>';
        return;
    }
    
    quizQuestions.forEach((q, index) => {
        const questionDiv = document.createElement('div');
        questionDiv.className = 'quiz-question-item';
        questionDiv.innerHTML = `
            <div class="question-text">${index + 1}. ${q.question}</div>
            <div class="quiz-options">
                ${q.options.map((option, optIndex) => `
                    <label class="quiz-option">
                        <input type="radio" name="q${index}" value="${optIndex}">
                        <span>${option}</span>
                    </label>
                `).join('')}
            </div>
        `;
        container.appendChild(questionDiv);
    });
}

function startQuizTimer() {
    if (quizTimer) clearInterval(quizTimer);
    quizTimer = setInterval(() => {
        timeRemaining--;
        updateTimerDisplay();
        if (timeRemaining <= 0) {
            clearInterval(quizTimer);
            handleQuizSubmit();
        }
    }, 1000);
}

function updateTimerDisplay() {
    if (!elements.quizTimerDisplay) return;
    const minutes = Math.floor(timeRemaining / 60);
    const seconds = timeRemaining % 60;
    elements.quizTimerDisplay.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    if (timeRemaining <= 60) {
        elements.quizTimerDisplay.classList.add('time-up');
    }
}

async function handleQuizSubmit(e) {
    if (e) e.preventDefault();
    
    // Check if all questions are answered
    const unanswered = [];
    quizQuestions.forEach((q, index) => {
        const selected = document.querySelector(`input[name="q${index}"]:checked`);
        if (!selected) {
            unanswered.push(index + 1);
        }
    });
    
    if (unanswered.length > 0) {
        const confirmSubmit = confirm(`You haven't answered ${unanswered.length} question(s): ${unanswered.join(', ')}\n\nDo you want to submit anyway?`);
        if (!confirmSubmit) {
            return;
        }
    }
    
    clearInterval(quizTimer);
    
    // Collect answers
    quizAnswers = {};
    quizQuestions.forEach((q, index) => {
        const selected = document.querySelector(`input[name="q${index}"]:checked`);
        quizAnswers[index] = selected ? parseInt(selected.value) : -1;
    });
    
    // Disable submit button and show loading
    const submitBtn = document.getElementById('btn-quiz-submit');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = '⏳ Grading...';
    }
    
    // Submit to API
    try {
        const profession = getSelectedProfession();
        const response = await fetch('/api/quiz/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                answers: quizAnswers,
                profession: profession 
            })
        });
        
        if (response.ok) {
            const result = await response.json();
            showQuizResults(result.score, result.passed, result.results);
        } else {
            // Fallback to client-side calculation
            const score = calculateQuizScore();
            const passed = score >= 7;
            showQuizResults(score, passed);
        }
    } catch (error) {
        console.error('Error submitting quiz:', error);
        const score = calculateQuizScore();
        const passed = score >= 7;
        showQuizResults(score, passed);
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Submit Answers';
        }
    }
}

function calculateQuizScore() {
    let correct = 0;
    if (!quizQuestions.length) return 0;
    quizQuestions.forEach((q, index) => {
        if (quizAnswers[index] === q.correct) {
            correct++;
        }
    });
    return correct;
}

function showQuizResults(score, passed, results = null) {
    showPage('results');
    
    const formattedScore = formatScoreForDisplay(score);
    const summary = passed
        ? 'Scored ' + formattedScore.numeric + '/100 on the MCQ assessment.'
        : 'Scored ' + formattedScore.numeric + '/100 on the MCQ assessment. Minimum to pass is 70.';
    updateUserStats('quiz', {
        passed,
        latestScore: {
            value: formattedScore.numeric,
            display: formattedScore.display,
            outOf: 100,
            passed
        },
        stageDetails: {
            score: formattedScore.numeric,
            outOf: 100,
            display: formattedScore.display,
            summary
        }
    });
    
    const scoreDisplay = document.getElementById('score-display');
    if (scoreDisplay) {
        scoreDisplay.textContent = `${score}/10`;
        scoreDisplay.style.color = passed ? 'var(--success)' : 'var(--danger)';
    }
    
    const statusDisplay = document.getElementById('status-display');
    if (statusDisplay) {
        statusDisplay.textContent = passed ? 'Passed' : 'Failed';
        statusDisplay.style.color = passed ? 'var(--success)' : 'var(--danger)';
    }
    
    if (elements.nextEssay) elements.nextEssay.classList.toggle('hidden', !passed);
    if (elements.redoQuiz) elements.redoQuiz.classList.toggle('hidden', passed);
    
    if (results) {
        showDetailedResults(results);
    } else {
        showDetailedResults();
    }
}

function showDetailedResults(apiResults = null) {
    const container = document.getElementById('results-details-container');
    if (!container) return;
    
    container.innerHTML = '';
    
    const createResultItem = (result, index) => {
        const resultDiv = document.createElement('div');
        resultDiv.className = `result-detail-item ${result.isCorrect ? 'correct' : 'incorrect'}`;
        resultDiv.innerHTML = `
            <div class="result-detail-header">
                <span class="result-detail-number">${result.questionIndex + 1}</span>
                <div class="result-detail-status ${result.isCorrect ? 'correct-badge' : 'incorrect-badge'}">
                    ${result.isCorrect ? '✓ Correct' : '✗ Incorrect'}
                </div>
            </div>
            <div class="result-detail-question">${result.question}</div>
            <div class="result-detail-answers">
                <div class="answer-item ${!result.isCorrect ? 'wrong' : ''}">
                    <span class="answer-label">Your Answer:</span>
                    <span class="answer-value">${result.userAnswer}</span>
                </div>
                ${!result.isCorrect ? `
                <div class="answer-item correct">
                    <span class="answer-label">Correct Answer:</span>
                    <span class="answer-value">${result.correctAnswer}</span>
                </div>
                ` : ''}
            </div>
            ${result.explanation ? `
            <div class="result-detail-explanation">
                <div class="explanation-label">Explanation:</div>
                <div class="explanation-text">${result.explanation}</div>
            </div>
            ` : ''}
        `;
        return resultDiv;
    };
    
    if (apiResults) {
        apiResults.forEach(result => {
            container.appendChild(createResultItem(result, result.questionIndex));
        });
    } else if (quizQuestions.length) {
        quizQuestions.forEach((q, index) => {
            const userAnswer = quizAnswers[index];
            const isCorrect = userAnswer === q.correct;
            const result = {
                questionIndex: index,
                question: q.question,
                userAnswer: userAnswer >= 0 ? q.options[userAnswer] : 'No answer',
                correctAnswer: q.options[q.correct],
                isCorrect: isCorrect,
                explanation: q.explanation || ''
            };
            container.appendChild(createResultItem(result, index));
        });
    }
}

// Authentication functions
async function handleAccountLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('account-login-email')?.value.trim();
    const password = document.getElementById('account-login-password')?.value.trim();
    
    clearAccountErrors();
    
    if (!email || !password) {
        showAccountError('account-login-email-error', 'Please fill in all fields');
        return;
    }
    
    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (response.ok && data.success) {
            isLoggedIn = true;
            if (elements.loginBtn) elements.loginBtn.classList.add('hidden');
            if (elements.getStartedBtn) elements.getStartedBtn.classList.add('hidden');
            if (elements.userMenu) elements.userMenu.classList.remove('hidden');
            if (elements.logoutBtn) elements.logoutBtn.classList.add('hidden');
            
            // Update dropdown user info
            if (elements.dropdownUsername && data.user) {
                elements.dropdownUsername.textContent = `${data.user.firstName} ${data.user.lastName}`;
            }
            if (elements.dropdownUseremail && data.user) {
                elements.dropdownUseremail.textContent = data.user.email;
            }
            
            // Show success message
            const successMsg = document.getElementById('account-login-success');
            if (successMsg) {
                successMsg.textContent = 'Login successful! Redirecting...';
                successMsg.classList.remove('hidden');
            }
            
            localStorage.setItem('currentUserEmail', email);
            if (data.user) {
                localStorage.setItem('currentUserName', `${data.user.firstName} ${data.user.lastName}`);
            }
            setTimeout(() => {
                // Redirect to home page after login
                window.location.href = '/';
            }, 1500);
        } else {
            showAccountError('account-login-email-error', data.error || 'Invalid credentials');
        }
    } catch (error) {
        showAccountError('account-login-email-error', 'Login failed. Please try again.');
    }
}

// Function to update UI after login
function updateUIForLoggedInUser(user) {
    console.log('Updating UI for logged in user:', user);
    
    // Set logged in state
    isLoggedIn = true;
    
    // Store user data
    const email = user.email || '';
    const firstName = user.firstName || email.split('@')[0];
    const lastName = user.lastName || '';
    const fullName = `${firstName} ${lastName}`.trim() || 'User';
    
    localStorage.setItem('currentUserEmail', email);
    localStorage.setItem('currentUserName', fullName);
    localStorage.setItem('currentUser', JSON.stringify(user));
    ensureUserStats(email);
    
    // Update UI elements
    if (elements.loginBtn) {
        elements.loginBtn.classList.add('hidden');
    }
    
    if (elements.getStartedBtn) {
        elements.getStartedBtn.classList.add('hidden');
    }
    
    if (elements.userMenu) {
        elements.userMenu.classList.remove('hidden');
    }
    
    if (elements.logoutBtn) {
        elements.logoutBtn.classList.add('hidden');
    }
    
    // Update dropdown user info
    if (elements.dropdownUseremail) {
        elements.dropdownUseremail.textContent = email;
    }
    
    if (elements.dropdownUsername) {
        elements.dropdownUsername.textContent = fullName;
    }
    
    console.log('UI updated successfully');
}

// Keep old handleLogin for modal compatibility
async function handleLogin(e) {
    if (e && e.preventDefault) {
        e.preventDefault();
    }
    
    console.log('handleLogin called');
    
    const emailInput = document.getElementById('login-email') || document.getElementById('account-login-email');
    const passwordInput = document.getElementById('login-password') || document.getElementById('account-login-password');
    
    const email = emailInput ? emailInput.value.trim() : '';
    const password = passwordInput ? passwordInput.value.trim() : '';
    
    console.log('Email:', email, 'Password length:', password?.length);
    
    if (!email || !password) {
        alert('Please enter both email and password');
        return false;
    }
    
    try {
        // Try API first
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (response.ok && data.success) {
            const currentUser = {
                email: data.user.email,
                firstName: data.user.firstName,
                lastName: data.user.lastName
            };
            
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            localStorage.setItem('currentUserEmail', email);
            localStorage.setItem('currentUserName', `${data.user.firstName} ${data.user.lastName}`);
            
            // Update UI
            updateUIForLoggedInUser(currentUser);
            
            // Hide modal
            const modal = document.getElementById('login-modal');
            if (modal) {
                modal.classList.remove('visible');
            }
            document.body.style.overflow = '';
            
            return false;
        } else {
            // Fallback to localStorage
            const users = JSON.parse(localStorage.getItem('users') || '[]');
            const user = users.find(u => u.email === email && u.password === password);
            
            if (user) {
                const currentUser = {
                    email: user.email,
                    firstName: user.firstName,
                    lastName: user.lastName
                };
                
                localStorage.setItem('currentUser', JSON.stringify(currentUser));
                localStorage.setItem('currentUserEmail', email);
                localStorage.setItem('currentUserName', `${user.firstName} ${user.lastName}`);
                
                // Update UI
                updateUIForLoggedInUser(currentUser);
                
                // Hide modal
                const modal = document.getElementById('login-modal');
                if (modal) {
                    modal.classList.remove('visible');
                }
                document.body.style.overflow = '';
                
                return false;
            } else {
                alert(data.error || 'Invalid email or password');
                return false;
            }
        }
    } catch (error) {
        console.error('Login error:', error);
        // Fallback to localStorage
        const users = JSON.parse(localStorage.getItem('users') || '[]');
        const user = users.find(u => u.email === email && u.password === password);
        
        if (user) {
            const currentUser = {
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName
            };
            
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            localStorage.setItem('currentUserEmail', email);
            localStorage.setItem('currentUserName', `${user.firstName} ${user.lastName}`);
            
            // Update UI
            updateUIForLoggedInUser(currentUser);
            
            // Hide modal
            const modal = document.getElementById('login-modal');
            if (modal) {
                modal.classList.remove('visible');
            }
            document.body.style.overflow = '';
            
            return false;
        } else {
            alert('Login failed. Please check your credentials.');
            return false;
        }
    }
}

// Make functions available globally
window.handleLogin = handleLogin;
window.updateUIForLoggedInUser = updateUIForLoggedInUser;

async function handleAccountRegister(e) {
    e.preventDefault();
    
    const firstName = document.getElementById('account-first-name')?.value.trim();
    const lastName = document.getElementById('account-last-name')?.value.trim();
    const email = document.getElementById('account-register-email')?.value.trim();
    const password = document.getElementById('account-register-password')?.value.trim();
    const confirmPassword = document.getElementById('account-confirm-password')?.value.trim();
    
    clearAccountErrors();
    
    if (!firstName || !lastName || !email || !password || !confirmPassword) {
        showAccountError('account-first-name-error', 'Please fill in all fields');
        return;
    }
    
    if (password.length < 6) {
        showAccountError('account-register-password-error', 'Password must be at least 6 characters');
        return;
    }
    
    if (password !== confirmPassword) {
        showAccountError('account-confirm-password-error', 'Passwords do not match');
        return;
    }
    
    try {
        const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ firstName, lastName, email, password })
        });
        
        const data = await response.json();
        
        if (response.ok && data.success) {
            const successMsg = document.getElementById('account-register-success');
            if (successMsg) {
                successMsg.textContent = 'Account created successfully! Please sign in.';
                successMsg.classList.remove('hidden');
            }
            // Switch to login page
            setTimeout(() => {
                showPage('account');
                if (document.getElementById('account-login-email')) {
                    document.getElementById('account-login-email').value = email;
                }
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }, 1000);
        } else {
            showAccountError('account-register-email-error', data.error || 'Registration failed');
        }
    } catch (error) {
        showAccountError('account-register-email-error', 'Registration failed. Please try again.');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    
    // Use account register handler if account page is visible
    if (document.getElementById('page-account') && !document.getElementById('page-account').classList.contains('hidden')) {
        await handleAccountRegister(e);
        return;
    }
    
    // Fallback to modal register
    const firstName = document.getElementById('first-name')?.value.trim();
    const lastName = document.getElementById('last-name')?.value.trim();
    const email = document.getElementById('register-email')?.value.trim();
    const password = document.getElementById('register-password')?.value.trim();
    const confirmPassword = document.getElementById('confirm-password')?.value.trim();
    
    clearRegisterErrors();
    
    if (!firstName || !lastName || !email || !password || !confirmPassword) {
        showRegisterError('register-email', 'Please fill in all fields');
        return;
    }
    
    if (password !== confirmPassword) {
        showRegisterError('confirm-password', 'Passwords do not match');
        return;
    }
    
    if (password.length < 6) {
        showRegisterError('register-password', 'Password must be at least 6 characters');
        return;
    }
    
    try {
        const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ firstName, lastName, email, password })
        });
        
        const data = await response.json();
        
        if (response.ok && data.success) {
            showRegisterSuccess();
            setTimeout(() => {
                if (elements.registerForm) elements.registerForm.reset();
                switchTab('login');
            }, 1500);
        } else {
            showRegisterError('register-email', data.error || 'Registration failed');
        }
    } catch (error) {
        showRegisterError('register-email', 'Registration failed. Please try again.');
    }
}

function toggleUserDropdown() {
    if (elements.userDropdown) {
        elements.userDropdown.classList.toggle('hidden');
    }
}

function closeUserDropdown() {
    if (elements.userDropdown) {
        elements.userDropdown.classList.add('hidden');
    }
}

function logout() {
    isLoggedIn = false;
    if (elements.loginBtn) elements.loginBtn.classList.remove('hidden');
    if (elements.getStartedBtn) elements.getStartedBtn.classList.remove('hidden');
    if (elements.userMenu) elements.userMenu.classList.add('hidden');
    if (elements.logoutBtn) elements.logoutBtn.classList.add('hidden');
    closeUserDropdown();
    localStorage.removeItem('currentUserEmail');
    localStorage.removeItem('currentUserName');
    localStorage.removeItem('currentUser');
    showPage('home');
}

// Modal functions
function showAccountPage() {
    if (isLoggedIn) {
        // If logged in, show user menu dropdown instead
        if (elements.userMenu) {
            toggleUserDropdown();
        }
        return;
    }
    // Show login modal - simple and direct
    showLoginModal();
}


function showLoginModal() {
    if (elements.loginModal) {
        elements.loginModal.classList.add('visible');
        switchTab('login');
        document.body.style.overflow = 'hidden';
    }
}

function hideLoginModal() {
    if (elements.loginModal) {
        elements.loginModal.classList.remove('visible');
        // Restore body scroll
        document.body.style.overflow = '';
    }
}

function showProfileModal() {
    if (!isLoggedIn) {
        showAccountPage();
        return;
    }
    const profileModal = document.getElementById('profile-modal');
    if (!profileModal) return;
    
        // Load user data
        const userName = localStorage.getItem('currentUserName') || 'User';
        const userEmail = localStorage.getItem('currentUserEmail') || 'user@example.com';
        
    // Split name
    const nameParts = userName.split(' ');
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';
    
    // Update display
    const firstNameDisplay = document.getElementById('profile-display-firstname');
    const lastNameDisplay = document.getElementById('profile-display-lastname');
    const emailDisplay = document.getElementById('profile-display-email');
    
    if (firstNameDisplay) firstNameDisplay.textContent = firstName;
    if (lastNameDisplay) lastNameDisplay.textContent = lastName;
    if (emailDisplay) emailDisplay.textContent = userEmail;
    
    // Show view mode
    const profileView = document.getElementById('profile-view');
    const profileEdit = document.getElementById('profile-edit');
    if (profileView) profileView.classList.remove('hidden');
    if (profileEdit) profileEdit.classList.add('hidden');
        
        profileModal.classList.add('visible');
    document.body.style.overflow = 'hidden';
}

function hideProfileModal() {
    const profileModal = document.getElementById('profile-modal');
    if (profileModal) {
        profileModal.classList.remove('visible');
        document.body.style.overflow = '';
    }
}

function showContactModal() {
    const contactModal = document.getElementById('contact-modal');
    if (!contactModal) return;
    const form = document.getElementById('contact-modal-form');
    const success = document.getElementById('contact-modal-success');
    if (form) form.reset();
    if (success) success.classList.add('hidden');
    contactModal.classList.add('visible');
    document.body.style.overflow = 'hidden';
}

function hideContactModal() {
    const contactModal = document.getElementById('contact-modal');
    if (contactModal) {
        contactModal.classList.remove('visible');
        document.body.style.overflow = '';
    }
}

function showProfileEdit() {
    const profileView = document.getElementById('profile-view');
    const profileEdit = document.getElementById('profile-edit');
    
    // Load current data into form
    const userName = localStorage.getItem('currentUserName') || 'User';
    const userEmail = localStorage.getItem('currentUserEmail') || 'user@example.com';
    
    const nameParts = userName.split(' ');
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';
    
    const firstNameInput = document.getElementById('edit-firstname');
    const lastNameInput = document.getElementById('edit-lastname');
    const emailInput = document.getElementById('edit-email');
    
    if (firstNameInput) firstNameInput.value = firstName;
    if (lastNameInput) lastNameInput.value = lastName;
    if (emailInput) emailInput.value = userEmail;
    
    // Hide success message
    const successMsg = document.getElementById('profile-edit-success');
    if (successMsg) successMsg.classList.add('hidden');
    
    // Toggle views
    if (profileView) profileView.classList.add('hidden');
    if (profileEdit) profileEdit.classList.remove('hidden');
}

function cancelProfileEdit() {
    const profileView = document.getElementById('profile-view');
    const profileEdit = document.getElementById('profile-edit');
    
    if (profileView) profileView.classList.remove('hidden');
    if (profileEdit) profileEdit.classList.add('hidden');
}

function populateDashboardModal(stats) {
    const sanitized = sanitizeStats(stats);
    const totalStages = STAGE_ORDER.length;
    const stageResults = sanitized.stageResults || getDefaultStageResults();
    const completed = Math.min(sanitized.completedStages, totalStages);
    const progressPercent = Math.min(Math.max(
        sanitized.progressPercent != null ? sanitized.progressPercent : Math.round((completed / totalStages) * 100),
        0
    ), 100);

    const progressPercentEl = document.getElementById('dashboard-progress-percent');
    if (progressPercentEl) progressPercentEl.textContent = progressPercent + '%';

    const progressBarEl = document.getElementById('dashboard-progress-bar');
    if (progressBarEl) progressBarEl.style.width = progressPercent + '%';

    const progressTextEl = document.getElementById('dashboard-progress-text');
    if (progressTextEl) progressTextEl.textContent = completed + '/' + totalStages + ' Stages';

    const scoreValueEl = document.getElementById('dashboard-score-value');
    const scoreLabelEl = document.getElementById('dashboard-score-label');
    const scoreStatusEl = document.getElementById('dashboard-score-status');

    if (sanitized.latestScore && sanitized.latestScore.value != null) {
        const formatted = formatScoreForDisplay(sanitized.latestScore.value);
        if (scoreValueEl) {
            scoreValueEl.textContent = sanitized.latestScore.display || formatted.display;
            scoreValueEl.style.color = sanitized.latestScore.passed ? 'var(--success)' : 'var(--danger)';
        }
        if (scoreLabelEl) scoreLabelEl.textContent = sanitized.latestScore.stageTitle || 'Latest Assessment';
        if (scoreStatusEl) {
            scoreStatusEl.classList.remove('success', 'danger', 'warning', 'neutral');
            const badgeClass = sanitized.latestScore.passed ? 'success' : 'danger';
            scoreStatusEl.classList.add(badgeClass);
            scoreStatusEl.textContent = sanitized.latestScore.status || (sanitized.latestScore.passed ? 'Passed' : 'Needs review');
        }
    } else {
        if (scoreValueEl) {
            scoreValueEl.textContent = '--/100';
            scoreValueEl.style.color = 'var(--text-secondary)';
        }
        if (scoreLabelEl) scoreLabelEl.textContent = 'No assessments yet';
        if (scoreStatusEl) {
            scoreStatusEl.classList.remove('success', 'danger', 'warning', 'neutral');
            scoreStatusEl.classList.add('neutral');
            scoreStatusEl.textContent = 'Not available';
        }
    }

    const stageRowsContainer = document.getElementById('dashboard-stage-rows');
    if (stageRowsContainer) {
        const rowsHtml = STAGE_ORDER.map((stage) => {
            const result = stageResults[stage.key] || {};
            const status = result.status || 'pending';
            let statusLabel = 'Not started';
            let statusClass = 'neutral';
            if (status === 'passed') {
                statusLabel = 'Passed';
                statusClass = 'success';
            } else if (status === 'failed') {
                statusLabel = 'Needs review';
                statusClass = 'danger';
            }

            const scoreDisplay = result.displayScore || '--/100';
            const scoreClass = status === 'passed' ? 'success' : (status === 'failed' ? 'danger' : 'neutral');
            const summaryText = result.summary && result.summary !== 'Not started'
                ? result.summary
                : (status === 'passed'
                    ? 'Completed successfully.'
                    : status === 'failed'
                        ? 'Requires attention before progressing.'
                        : 'Not started yet.');
            const updatedText = result.updatedAt ? new Date(result.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';

            return '<div class="stage-row">'
                + '<div class="stage-info">'
                    + '<div class="stage-name">' + escapeHtml(stage.title) + '</div>'
                    + '<div class="stage-meta">'
                        + '<span class="stage-summary">' + escapeHtml(summaryText) + '</span>'
                        + (updatedText ? '<span class="stage-updated">Updated ' + escapeHtml(updatedText) + '</span>' : '')
                    + '</div>'
                + '</div>'
                + '<div class="stage-status"><span class="status-badge ' + statusClass + '">' + statusLabel + '</span></div>'
                + '<div class="stage-score"><span class="stage-score-value ' + scoreClass + '">' + escapeHtml(scoreDisplay) + '</span></div>'
            + '</div>';
        }).join('');
        stageRowsContainer.innerHTML = rowsHtml;
    }

    const nextStageTitleEl = document.getElementById('dashboard-next-stage');
    const nextStageStatusEl = document.getElementById('dashboard-next-status');
    const nextStageMetaEl = document.getElementById('dashboard-next-meta');
    const actionBtn = document.getElementById('dashboard-action-btn');

    const nextDetails = getNextStageDetails(sanitized);
    if (nextStageTitleEl) nextStageTitleEl.textContent = nextDetails.title;
    if (nextStageStatusEl) nextStageStatusEl.textContent = nextDetails.status;

    if (nextStageMetaEl) {
        let metaText = nextDetails.summary || '';
        if (!nextDetails.completed) {
            const previousIndex = Math.max(0, nextDetails.stageNumber - 2);
            const previousStage = STAGE_ORDER[previousIndex];
            const previousResult = previousStage ? stageResults[previousStage.key] : null;
            if (previousResult) {
                if (previousResult.status === 'passed' && previousResult.displayScore) {
                    metaText = 'Previous stage "' + previousStage.title + '" scored ' + previousResult.displayScore + '.';
                } else if (previousResult.status === 'failed' && previousResult.summary) {
                    metaText = previousResult.summary;
                }
            }
        }
        nextStageMetaEl.textContent = metaText;
    }

    if (actionBtn) {
        actionBtn.textContent = nextDetails.actionLabel;
        actionBtn.dataset.action = nextDetails.completed ? 'complete' : 'continue';
        actionBtn.dataset.stage = nextDetails.stageNumber;
        actionBtn.disabled = false;
    }
}

function showDashboardModal() {
    if (!isLoggedIn) {
        showAccountPage();
        return;
    }
    const dashboardModal = document.getElementById('dashboard-modal');
    if (!dashboardModal) return;

    const stats = getUserStats();
    populateDashboardModal(stats);

    dashboardModal.classList.add('visible');
    document.body.style.overflow = "hidden";
}
function hideDashboardModal() {
    const dashboardModal = document.getElementById('dashboard-modal');
    if (dashboardModal) {
        dashboardModal.classList.remove('visible');
        document.body.style.overflow = '';
    }
}

function showRegisterPage() {
    showPage('register');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function switchAccountTab(tab) {
    // Keep for backwards compatibility but now we use separate pages
    if (tab === 'login') {
        showPage('account');
    } else {
        showPage('register');
    }
    clearAccountErrors();
}

function switchTab(tab) {
    if (tab === 'login') {
        if (elements.loginTab) elements.loginTab.classList.add('active');
        if (elements.registerTab) elements.registerTab.classList.remove('active');
        if (elements.loginSection) elements.loginSection.classList.add('active');
        if (elements.registerSection) elements.registerSection.classList.remove('active');
    } else {
        if (elements.registerTab) elements.registerTab.classList.add('active');
        if (elements.loginTab) elements.loginTab.classList.remove('active');
        if (elements.registerSection) elements.registerSection.classList.add('active');
        if (elements.loginSection) elements.loginSection.classList.remove('active');
    }
    clearAllErrors();
}

// Error handling
function showLoginError(field, message) {
    const formGroup = document.querySelector(`#${field}`)?.closest('.form-group');
    if (!formGroup) return;
    const errorMessage = formGroup.querySelector('.error-message');
    formGroup.classList.add('error');
    if (errorMessage) errorMessage.textContent = message;
}

function showRegisterError(field, message) {
    const formGroup = document.querySelector(`#${field}`)?.closest('.form-group');
    if (!formGroup) return;
    const errorMessage = formGroup.querySelector('.error-message');
    formGroup.classList.add('error');
    if (errorMessage) errorMessage.textContent = message;
}

function clearLoginErrors() {
    if (!elements.loginForm) return;
    const formGroups = elements.loginForm.querySelectorAll('.form-group');
    formGroups.forEach(group => group.classList.remove('error'));
}

function clearRegisterErrors() {
    if (!elements.registerForm) return;
    const formGroups = elements.registerForm.querySelectorAll('.form-group');
    formGroups.forEach(group => group.classList.remove('error'));
}

function clearAllErrors() {
    clearLoginErrors();
    clearRegisterErrors();
    clearAccountErrors();
}

// Account page error handling
function showAccountError(errorId, message) {
    const errorElement = document.getElementById(errorId);
    if (errorElement) {
        errorElement.textContent = message;
        errorElement.classList.add('show');
    }
}

function clearAccountErrors() {
    const errorMessages = document.querySelectorAll('#page-account .error-message');
    errorMessages.forEach(msg => {
        msg.classList.remove('show');
        msg.textContent = '';
    });
}

function showLoginSuccess() {
    if (!elements.loginForm) return;
    const successDiv = document.createElement('div');
    successDiv.className = 'login-success-message';
    successDiv.textContent = 'Login successful! Redirecting...';
    elements.loginForm.parentNode.insertBefore(successDiv, elements.loginForm);
    setTimeout(() => {
        if (successDiv.parentNode) successDiv.parentNode.removeChild(successDiv);
    }, 2000);
}

function showRegisterSuccess() {
    if (!elements.registerForm) return;
    const successDiv = document.createElement('div');
    successDiv.className = 'login-success-message';
    successDiv.textContent = 'Account created successfully!';
    elements.registerForm.parentNode.insertBefore(successDiv, elements.registerForm);
    setTimeout(() => {
        if (successDiv.parentNode) successDiv.parentNode.removeChild(successDiv);
    }, 2000);
}

// Chat functions
let chatQuestionIndex = 0;

function sendChatMessage() {
    const chatInput = document.getElementById('chat-input');
    if (!chatInput) {
        console.error('Chat input not found');
        return;
    }
    
    const message = chatInput.value.trim();
    if (!message) {
        console.log('Empty message, not sending');
        return;
    }
    
    console.log('Sending chat message:', message);
    
    addChatMessage(message, 'user');
    chatInput.value = '';
    
    // Update send button state
    const btnSendMessage = document.getElementById('btn-send-message');
    if (btnSendMessage) {
        btnSendMessage.disabled = true;
    }
    
    // Use profession-specific questions if available
    const questions = window.chatQuestions || [];
    let botResponse = '';
    
    if (questions.length > 0 && chatQuestionIndex < questions.length) {
        botResponse = questions[chatQuestionIndex];
        chatQuestionIndex++;
    } else {
        // Fallback responses
        const fallbackResponses = [
            "That's an interesting perspective. Can you elaborate?",
            "Thank you for sharing. What challenges might you face?",
            "Excellent point. How do you stay updated?",
            "I appreciate your honesty. What steps would you take?",
            "Great example. Can you tell me about working under pressure?"
        ];
        botResponse = fallbackResponses[Math.floor(Math.random() * fallbackResponses.length)];
    }
    
    setTimeout(() => {
        addChatMessage(botResponse, 'bot');
    }, 1000);
}

function addChatMessage(message, sender) {
    const chatWindow = document.getElementById('chat-window');
    if (!chatWindow) {
        console.error('Chat window not found');
        return;
    }
    
    console.log('Adding chat message:', { message, sender });
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `chat-bubble ${sender}`;
    messageDiv.innerHTML = `
        <div class="chat-avatar">${sender === 'user' ? 'U' : 'AI'}</div>
        <div class="chat-content">
            <div class="chat-name">${sender === 'user' ? 'You' : 'AI Interviewer'}</div>
            <div class="chat-message">${message}</div>
        </div>
    `;
    chatWindow.appendChild(messageDiv);
    chatWindow.scrollTop = chatWindow.scrollHeight;
}

// Enhanced chat functionality - moved to init to avoid duplicate registration

// Setup event listeners
function setupEventListeners() {
    const professionSelectElement = document.getElementById('profession-select');

    if (elements.beginChallenge) elements.beginChallenge.addEventListener('click', startChallenge);
    if (elements.beginChallengeBottom) elements.beginChallengeBottom.addEventListener('click', startChallenge);
    
    // Learn More button - scroll to features
    const btnLearnMore = document.getElementById('btn-learn-more');
    if (btnLearnMore) {
        btnLearnMore.addEventListener('click', () => {
            const featuresSection = document.querySelector('.features-section');
            if (featuresSection) {
                featuresSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    }
    
    // Check Score button - scroll to features or show assessment
    const btnCheckScore = document.getElementById('btn-check-score');
    if (btnCheckScore) {
        btnCheckScore.addEventListener('click', () => {
            if (isLoggedIn) {
                // If logged in, go to profile/dashboard to see scores
                showPage('resume');
                currentStage = 1;
            } else {
                // If not logged in, scroll to features to learn more
                const featuresSection = document.querySelector('.features-section');
                if (featuresSection) {
                    featuresSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            }
        });
    }
    
    // Dropdown Assessment Links
    const dropdownLinks = document.querySelectorAll('.dropdown-link[data-stage]');
    dropdownLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const stage = link.getAttribute('data-stage');
            
            if (!isLoggedIn) {
                showAccountPage();
                return;
            }
            
            // Map stage to page and stage number
            const stageMap = {
                'resume': { page: 'resume', stage: 1 },
                'quiz': { page: 'quiz', stage: 2 },
                'essay': { page: 'essay', stage: 3 },
                'psychology': { page: 'psychology', stage: 4 },
                'chat': { page: 'chat', stage: 5 }
            };
            
            if (stageMap[stage]) {
                currentStage = stageMap[stage].stage;
                showPage(stageMap[stage].page);
            }
        });
    });
    
    // Progress Tracker Link
    const progressTrackerLink = document.getElementById('nav-progress-tracker');
    if (progressTrackerLink) {
        progressTrackerLink.addEventListener('click', (e) => {
            e.preventDefault();
            if (!isLoggedIn) {
                showAccountPage();
            } else {
                showPage('resume');
                currentStage = 1;
            }
        });
    }
    if (elements.loginBtn) {
        elements.loginBtn.addEventListener('click', showAccountPage);
    }
    if (elements.getStartedBtn) {
        elements.getStartedBtn.addEventListener('click', () => {
            if (isLoggedIn) {
                showPage('resume');
                currentStage = 1;
            } else {
                showAccountPage();
            }
        });
    }
    if (elements.logoutBtn) elements.logoutBtn.addEventListener('click', logout);
    
    // User menu events
    if (elements.userAvatarBtn) {
        elements.userAvatarBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleUserDropdown();
        });
    }
    
    if (elements.menuLogout) {
        elements.menuLogout.addEventListener('click', (e) => {
            e.preventDefault();
            closeUserDropdown();
            logout();
        });
    }
    
    if (elements.menuProfile) {
        elements.menuProfile.addEventListener('click', (e) => {
            e.preventDefault();
            closeUserDropdown();
            if (!isLoggedIn) {
                showAccountPage();
                return;
            }
            showProfileModal();
        });
    }
    
    if (elements.menuDashboard) {
        elements.menuDashboard.addEventListener('click', (e) => {
            e.preventDefault();
            closeUserDropdown();
            if (!isLoggedIn) {
                showAccountPage();
                return;
            }
            showDashboardModal();
        });
    }
    
    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
        if (elements.userMenu && !elements.userMenu.contains(e.target)) {
            closeUserDropdown();
        }
    });
    
    // Navigation menu handlers
    const navAbout = document.getElementById('nav-about');
    const navContact = document.getElementById('nav-contact');
    
    if (navAbout) {
        navAbout.addEventListener('click', (e) => {
            e.preventDefault();
            showPage('home');
            setTimeout(() => {
                const aboutSection = document.getElementById('about');
                if (aboutSection) {
                    aboutSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            }, 100);
        });
    }
    
    if (navContact) {
        navContact.addEventListener('click', (e) => {
            e.preventDefault();
            showContactModal();
        });
    }
    
    // Logo click handler
    if (elements.logo) {
        elements.logo.addEventListener('click', () => {
            showPage('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }
    
    if (elements.quizForm) elements.quizForm.addEventListener('submit', handleQuizSubmit);
    if (elements.quizPrev) elements.quizPrev.addEventListener('click', () => goToStage(1));
    
    if (elements.nextEssay) elements.nextEssay.addEventListener('click', () => goToStage(3));
    if (elements.redoQuiz) elements.redoQuiz.addEventListener('click', () => goToStage(2));
    if (elements.essayPass) {
        elements.essayPass.addEventListener('click', async () => {
            const essayInput = document.getElementById('essay-q1');
            const essayText = essayInput ? essayInput.value : '';
            
            if (!essayText || essayText.trim().length < 500) {
                alert('Please write at least 500 characters before submitting.');
                return;
            }
            
            // Disable button and show loading
            const submitBtn = elements.essayPass;
            const originalText = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = '⏳ AI is evaluating your essay...';
            
            try {
                const profession = getSelectedProfession();
                const promptElement = document.querySelector('.essay-prompt p');
                const prompt = promptElement ? promptElement.textContent.replace(/"/g, '').trim() : '';
                
                // Call AI evaluation API
                const response = await fetch('/api/essay/evaluate', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        essay: essayText,
                        profession: profession,
                        prompt: prompt
                    })
                });
                
                if (response.ok) {
                    const result = await response.json();
                    showEssayEvaluationResult(result, essayText);
                } else {
                    // Fallback to basic evaluation
                    const score = evaluateEssayScore(essayText);
                    const words = essayText.trim() ? essayText.trim().split(/\s+/).filter(Boolean).length : 0;
                    const summary = 'Submitted ' + words + ' words (' + essayText.trim().length + ' characters).';
                    handleStageResult(result.passed !== false, 'essay', {
                        score,
                        summary
                    });
                }
            } catch (error) {
                console.error('Essay evaluation error:', error);
                // Fallback to basic evaluation
                const score = evaluateEssayScore(essayText);
                const words = essayText.trim() ? essayText.trim().split(/\s+/).filter(Boolean).length : 0;
                const summary = 'Submitted ' + words + ' words (' + essayText.trim().length + ' characters).';
                handleStageResult(true, 'essay', {
                    score,
                    summary
                });
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }
        });
    }
    if (elements.essayFail) {
        elements.essayFail.addEventListener('click', () => {
            handleStageResult(false, 'essay', {
                score: 45,
                summary: 'Essay did not meet the minimum requirements.'
            });
        });
    }
    if (elements.essayPrev) elements.essayPrev.addEventListener('click', () => goToStage(2));
    
    if (elements.psychologyPass) {
        elements.psychologyPass.addEventListener('click', async () => {
            const form = document.getElementById('psychology-form');
            const answered = form ? form.querySelectorAll('input[type="radio"]:checked').length : 0;
            if (answered < 3) {
                alert('Please answer all psychology questions before submitting.');
                return;
            }
            
            // Disable button and show loading
            const submitBtn = elements.psychologyPass;
            const originalText = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = '⏳ Evaluating your responses...';
            
            try {
                // Collect answers
                const answers = [];
                const questionInputs = form.querySelectorAll('input[type="radio"]:checked');
                questionInputs.forEach(input => {
                    answers.push(input.value);
                });
                
                const profession = getSelectedProfession();
                
                // Call psychology evaluation API
                const response = await fetch('/api/psychology/evaluate', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        answers: answers,
                        profession: profession
                    })
                });
                
                if (response.ok) {
                    const result = await response.json();
                    console.log('Psychology evaluation result:', result);
                    // Show evaluation result - DO NOT call handleStageResult here
                    // User must click "Continue" button to proceed
                    showPsychologyEvaluationResult(result);
                } else {
                    const errorData = await response.json().catch(() => ({}));
                    console.error('Psychology evaluation failed:', response.status, errorData);
                    alert('Failed to evaluate psychology assessment. Please try again.');
                    submitBtn.disabled = false;
                    submitBtn.textContent = originalText;
                }
            } catch (error) {
                console.error('Psychology evaluation error:', error);
                alert('An error occurred while evaluating your assessment. Please try again.');
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }
        });
    }
    if (elements.psychologyFail) {
        elements.psychologyFail.addEventListener('click', () => {
            handleStageResult(false, 'psychology', {
                score: 50,
                summary: 'Psychology assessment requires additional review.'
            });
        });
    }

    if (elements.psychologyPrev) elements.psychologyPrev.addEventListener('click', () => goToStage(3));
    
    if (elements.sendMessage) elements.sendMessage.addEventListener('click', sendChatMessage);
    if (elements.chatPass) {
        elements.chatPass.addEventListener('click', () => {
            const userMessages = document.querySelectorAll('.chat-bubble.user');
            if (userMessages.length === 0) {
                alert('Please interact with the AI interviewer before completing the interview.');
                return;
            }
            const score = evaluateChatScore();
            if (score < 70) {
                alert('Share a bit more detail with the AI interviewer to complete this stage.');
                return;
            }
            const summary = 'Completed virtual interview with ' + userMessages.length + ' response' + (userMessages.length === 1 ? '' : 's') + '.';
            handleStageResult(true, 'chat', {
                score,
                summary
            });
        });
    }

    if (elements.chatFail) {
        elements.chatFail.addEventListener('click', () => {
            handleStageResult(false, 'chat', {
                score: 40,
                summary: 'Interview ended early. Re-engage with the AI interviewer when you are ready.'
            });
        });
    }
    if (elements.chatPrev) elements.chatPrev.addEventListener('click', () => goToStage(4));
    
    if (elements.restart) elements.restart.addEventListener('click', () => { currentStage = 1; showPage('home'); });
    if (elements.home) elements.home.addEventListener('click', () => showPage('home'));
    if (elements.retry) elements.retry.addEventListener('click', () => goToStage(currentStage));
    if (elements.homeFail) elements.homeFail.addEventListener('click', () => showPage('home'));
    if (elements.viewDashboard) elements.viewDashboard.addEventListener('click', () => showPage('home'));
    
    // Simple form handlers - no complex logic
    if (elements.loginForm) {
        elements.loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            await handleLogin(e);
        });
    }
    
    if (elements.registerForm) {
        elements.registerForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            await handleRegister(e);
        });
    }
    
    // Account page handlers
    const accountLoginForm = document.getElementById('account-login-form');
    const accountRegisterForm = document.getElementById('account-register-form');
    const loginSignupLink = document.getElementById('login-signup-link');
    const registerSigninLink = document.getElementById('register-signin-link');
    const loginForgotLink = document.getElementById('login-forgot-link');
    
    if (accountLoginForm) {
        accountLoginForm.addEventListener('submit', handleAccountLogin);
    }
    
    if (accountRegisterForm) {
        accountRegisterForm.addEventListener('submit', handleAccountRegister);
    }
    
    if (loginSignupLink) {
        loginSignupLink.addEventListener('click', (e) => {
            e.preventDefault();
            showRegisterPage();
        });
    }
    
    if (registerSigninLink) {
        registerSigninLink.addEventListener('click', (e) => {
            e.preventDefault();
            showPage('account');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }
    
    if (loginForgotLink) {
        loginForgotLink.addEventListener('click', (e) => {
            e.preventDefault();
            alert('Password reset feature coming soon!');
        });
    }
    
    // Social login buttons (placeholder)
    document.querySelectorAll('.btn-social').forEach(btn => {
        btn.addEventListener('click', () => {
            alert('Social login coming soon!');
        });
    });
    // Simple modal close handlers
    if (elements.modalCloseBtn) {
        elements.modalCloseBtn.addEventListener('click', hideLoginModal);
    }
    if (elements.cancelLoginBtn) {
        elements.cancelLoginBtn.addEventListener('click', hideLoginModal);
    }
    if (elements.cancelRegisterBtn) {
        elements.cancelRegisterBtn.addEventListener('click', hideLoginModal);
    }
    
    // Close modal when clicking outside
    if (elements.loginModal) {
        elements.loginModal.addEventListener('click', (e) => {
            if (e.target === elements.loginModal) {
                hideLoginModal();
            }
        });
    }
    
    // Profile Modal Events
    const profileModalClose = document.getElementById('profile-modal-close');
    const btnEditProfile = document.getElementById('btn-edit-profile');
    const btnCancelEdit = document.getElementById('btn-cancel-edit');
    const profileEditForm = document.getElementById('profile-edit-form');
    const profileModal = document.getElementById('profile-modal');
    const btnChangePassword = document.getElementById('btn-change-password');
    
    if (profileModalClose) {
        profileModalClose.addEventListener('click', hideProfileModal);
    }
    
    if (btnEditProfile) {
        btnEditProfile.addEventListener('click', showProfileEdit);
    }
    
    if (btnCancelEdit) {
        btnCancelEdit.addEventListener('click', cancelProfileEdit);
    }
    
    if (profileEditForm) {
        profileEditForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const firstName = document.getElementById('edit-firstname').value.trim();
            const lastName = document.getElementById('edit-lastname').value.trim();
            const email = document.getElementById('edit-email').value.trim();
            
            if (!firstName || !lastName || !email) {
                alert('Please fill in all fields');
                return;
            }
            
            // Update localStorage
            const fullName = `${firstName} ${lastName}`;
            localStorage.setItem('currentUserName', fullName);
            localStorage.setItem('currentUserEmail', email);
            
            // Update dropdown display
            if (elements.dropdownUsername) {
                elements.dropdownUsername.textContent = fullName;
            }
            if (elements.dropdownUseremail) {
                elements.dropdownUseremail.textContent = email;
            }
            
            // Update profile display
            const firstNameDisplay = document.getElementById('profile-display-firstname');
            const lastNameDisplay = document.getElementById('profile-display-lastname');
            const emailDisplay = document.getElementById('profile-display-email');
            
            if (firstNameDisplay) firstNameDisplay.textContent = firstName;
            if (lastNameDisplay) lastNameDisplay.textContent = lastName;
            if (emailDisplay) emailDisplay.textContent = email;
            
            // Show success and return to view mode
            const successMsg = document.getElementById('profile-edit-success');
            if (successMsg) {
                successMsg.classList.remove('hidden');
                setTimeout(() => {
                    successMsg.classList.add('hidden');
                    cancelProfileEdit();
                }, 1500);
            }
        });
    }
    
    if (profileModal) {
        profileModal.addEventListener('click', (e) => {
            if (e.target === profileModal) {
                hideProfileModal();
            }
        });
    }
    
    if (btnChangePassword) {
        btnChangePassword.addEventListener('click', () => {
            if (!isLoggedIn) {
                showAccountPage();
                return;
            }
            const currentPassword = prompt('Enter current password:');
            if (!currentPassword) return;
            
            const newPassword = prompt('Enter new password (6-16 characters):');
            if (!newPassword) return;
            
            if (newPassword.length >= 6 && newPassword.length <= 16) {
                const confirmPassword = prompt('Confirm new password:');
                if (confirmPassword === newPassword) {
                    // In real app, would call API here
                    alert('Password changed successfully!');
                } else {
                    alert('Passwords do not match.');
                }
            } else {
                alert('Password must be between 6-16 characters.');
            }
        });
    }
    
    const contactModal = document.getElementById('contact-modal');
    const contactModalClose = document.getElementById('contact-modal-close');
    const contactModalForm = document.getElementById('contact-modal-form');
    const contactModalSuccess = document.getElementById('contact-modal-success');
    
    if (contactModalClose) {
        contactModalClose.addEventListener('click', hideContactModal);
    }
    
    if (contactModal) {
        contactModal.addEventListener('click', (e) => {
            if (e.target === contactModal) {
                hideContactModal();
            }
        });
    }
    
    if (contactModalForm) {
        contactModalForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const nameInput = document.getElementById('contact-modal-name');
            const emailInput = document.getElementById('contact-modal-email');
            const messageInput = document.getElementById('contact-modal-message');
            const name = nameInput ? nameInput.value.trim() : '';
            const email = emailInput ? emailInput.value.trim() : '';
            const message = messageInput ? messageInput.value.trim() : '';
            
            if (!name || !email || !message) {
                alert('Please complete all fields before sending.');
                return;
            }
            
            const entry = {
                name,
                email,
                message,
                submittedAt: new Date().toISOString()
            };
            saveContactMessage(entry);
            
            if (contactModalSuccess) {
                contactModalSuccess.classList.remove('hidden');
                setTimeout(() => {
                    contactModalSuccess.classList.add('hidden');
                }, 2500);
            }
            
            if (contactModalForm) {
                contactModalForm.reset();
            }
        });
    }
    
    const dashboardModal = document.getElementById('dashboard-modal');
    const dashboardModalClose = document.getElementById('dashboard-modal-close');
    const dashboardActionBtn = document.getElementById('dashboard-action-btn');
    
    if (dashboardModalClose) {
        dashboardModalClose.addEventListener('click', hideDashboardModal);
    }
    
    if (dashboardModal) {
        dashboardModal.addEventListener('click', (e) => {
            if (e.target === dashboardModal) {
                hideDashboardModal();
            }
        });
    }
    
    if (dashboardActionBtn) {
        dashboardActionBtn.addEventListener('click', () => {
            const action = dashboardActionBtn.dataset.action;
            const stageNumber = parseInt(dashboardActionBtn.dataset.stage, 10);
            hideDashboardModal();
            if (action === 'complete') {
                showPage('success');
            } else if (!Number.isNaN(stageNumber)) {
                goToStage(stageNumber);
            } else {
                goToStage(1);
            }
        });
    }
    
    // Delete account
    const deleteAccountBtn = document.getElementById('btn-delete-account');
    if (deleteAccountBtn) {
        deleteAccountBtn.addEventListener('click', () => {
            if (confirm('⚠️ Are you sure you want to delete your account? This action cannot be undone.')) {
                if (confirm('This will permanently delete all your data. Type DELETE to confirm:')) {
                    alert('Account deletion is a destructive action. Please contact support for assistance.');
                }
            }
        });
    }
    
    // Modal tabs - simple
    if (elements.loginTab) {
        elements.loginTab.addEventListener('click', () => switchTab('login'));
    }
    
    if (elements.registerTab) {
        elements.registerTab.addEventListener('click', () => switchTab('register'));
    }
    
    if (elements.loginModal) {
        elements.loginModal.addEventListener('click', (e) => {
            if (e.target === elements.loginModal) hideLoginModal();
        });
    }
    
    // Load saved theme on page load
    const savedTheme = localStorage.getItem('setting-theme') || 'light';
    if (savedTheme === 'dark') {
        document.body.classList.add('theme-dark');
    } else if (savedTheme === 'light') {
        document.body.classList.add('theme-light');
    } else {
        // Auto theme - follow system preference
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
            document.body.classList.add('theme-dark');
        } else {
            document.body.classList.add('theme-light');
        }
    }
    
    // Stage navigation clicks
    if (elements.stageSteps) {
        elements.stageSteps.forEach((step, index) => {
            step.addEventListener('click', () => {
                if (index + 1 <= currentStage) {
                    goToStage(index + 1);
                }
            });
        });
    }
}

// Initialize
// Reset all modals on page load
function resetModals() {
    // Hide all modals
    const allModals = ['login-modal', 'profile-modal', 'dashboard-modal', 'contact-modal', 'tutorial-modal'];
    allModals.forEach(modalId => {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('visible');
        }
    });
    
    // Reset body overflow
    document.body.style.overflow = '';
}

function init() {
    resetModals();
    initializeElements();
    setupEventListeners();
    showPage('home');
    updateStageNavigator();
    
    // Check if user is logged in
    const currentUser = localStorage.getItem('currentUserEmail');
    if (currentUser) {
        isLoggedIn = true;
        if (elements.loginBtn) elements.loginBtn.classList.add('hidden');
        if (elements.getStartedBtn) elements.getStartedBtn.classList.add('hidden');
        if (elements.userMenu) elements.userMenu.classList.remove('hidden');
        if (elements.logoutBtn) elements.logoutBtn.classList.add('hidden');
        
        // Load user info from localStorage
        const storedEmail = localStorage.getItem('currentUserEmail');
        const storedName = localStorage.getItem('currentUserName');
        ensureUserStats(storedEmail);
        if (elements.dropdownUseremail && storedEmail) {
            elements.dropdownUseremail.textContent = storedEmail;
        }
        if (elements.dropdownUsername && storedName) {
            elements.dropdownUsername.textContent = storedName;
        } else if (elements.dropdownUsername) {
            elements.dropdownUsername.textContent = 'User';
        }
    }
    
    // init language
    const savedLang = localStorage.getItem('lang') || 'en';
    setLanguage(savedLang);
    
    // Essay character counter
    const essayTextarea = document.getElementById('essay-q1');
    const essayCharCount = document.getElementById('essay-char-count');
    if (essayTextarea && essayCharCount) {
        essayTextarea.addEventListener('input', () => {
            essayCharCount.textContent = essayTextarea.value.length;
        });
    }
    
    // Update results display format
    const updateResultsDisplay = () => {
        // This will be called after quiz submission
    };

    // Load questions
    loadQuestions();
    
    // File upload handler for resume
    const resumeUpload = document.getElementById('resume-upload');
    const fileUploadArea = document.getElementById('file-upload-area');
    if (resumeUpload && fileUploadArea) {
        resumeUpload.addEventListener('change', (e) => {
            resetATSResults();
            const file = e.target.files[0];
            if (file) {
                // Validate file type
                if (file.type !== 'application/pdf') {
                    alert('Please upload a PDF file only.');
                    e.target.value = '';
                    return;
                }
                // Validate file size (5MB)
                if (file.size > 5 * 1024 * 1024) {
                    alert('File size must be less than 5MB.');
                    e.target.value = '';
                    return;
                }
                // Update UI
                const uploadText = fileUploadArea.querySelector('.upload-text');
                const uploadHint = fileUploadArea.querySelector('.upload-hint');
                if (uploadText) {
                    uploadText.textContent = `✓ ${file.name}`;
                    uploadText.style.color = 'var(--success)';
                }
                if (uploadHint) {
                    uploadHint.textContent = `File size: ${(file.size / 1024 / 1024).toFixed(2)} MB`;
                }
                fileUploadArea.classList.add('has-file');
                fileUploadArea.style.borderColor = 'var(--success)';
                fileUploadArea.style.background = 'rgba(16, 185, 129, 0.05)';
            }
        });
        
        // Drag and drop
        fileUploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            fileUploadArea.style.borderColor = 'var(--primary)';
            fileUploadArea.style.background = 'rgba(0, 101, 255, 0.1)';
        });
        
        fileUploadArea.addEventListener('dragleave', (e) => {
            e.preventDefault();
            fileUploadArea.style.borderColor = 'var(--border)';
            fileUploadArea.style.background = 'var(--bg-secondary)';
        });
        
        fileUploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            resetATSResults();
            const file = e.dataTransfer.files[0];
            if (file && file.type === 'application/pdf') {
                if (file.size <= 5 * 1024 * 1024) {
                    resumeUpload.files = e.dataTransfer.files;
                    const event = new Event('change', { bubbles: true });
                    resumeUpload.dispatchEvent(event);
                } else {
                    alert('File size must be less than 5MB.');
                }
            } else {
                alert('Please upload a PDF file only.');
            }
            fileUploadArea.style.borderColor = 'var(--border)';
            fileUploadArea.style.background = 'var(--bg-secondary)';
        });
    }
    
    if (professionSelectElement) {
        professionSelectElement.addEventListener('change', () => {
            latestATSResult = null;
            resetATSResults();
            updateATSGuidelines(professionSelectElement.value);
        });
    }

    const btnRunATS = document.getElementById('btn-run-ats');
    if (btnRunATS) {
        btnRunATS.addEventListener('click', handleATSButtonClick);
    }

    updateATSGuidelines(professionSelectElement ? professionSelectElement.value : '');

    loadATSProfiles()
        .then(() => updateATSGuidelines(professionSelectElement ? professionSelectElement.value : ''))
        .catch(() => updateATSGuidelines(professionSelectElement ? professionSelectElement.value : ''));
    
    // Essay character counter enhancement
    const essayTextareaElement = document.getElementById('essay-q1');
    if (essayTextareaElement) {
        const charCounter = document.getElementById('essay-char-count') || document.createElement('div');
        if (!document.getElementById('essay-char-count')) {
            charCounter.id = 'essay-char-count';
            charCounter.className = 'char-counter';
            essayTextareaElement.parentElement.appendChild(charCounter);
        }
        essayTextareaElement.addEventListener('input', () => {
            const count = essayTextareaElement.value.length;
            const charCountSpan = document.querySelector('#essay-char-count span') || charCounter;
            if (charCountSpan) {
                charCountSpan.textContent = count;
            }
            charCounter.textContent = `${count} / 500 characters (minimum)`;
            
            // Remove previous classes
            charCounter.classList.remove('warning', 'error');
            
            if (count < 500) {
                charCounter.classList.add('error');
                charCounter.style.color = 'var(--danger)';
            } else if (count < 600) {
                charCounter.classList.add('warning');
                charCounter.style.color = 'var(--warning)';
            } else {
                charCounter.style.color = 'var(--success)';
            }
            
            // Enable/disable submit button
            const essaySubmit = document.getElementById('btn-essay-pass');
            if (essaySubmit) {
                essaySubmit.disabled = count < 500;
                if (count < 500) {
                    essaySubmit.style.opacity = '0.5';
                    essaySubmit.style.cursor = 'not-allowed';
                } else {
                    essaySubmit.style.opacity = '1';
                    essaySubmit.style.cursor = 'pointer';
                }
            }
        });
    }
    
    // Psychology assessment - better UX
    document.querySelectorAll('.option-item').forEach(item => {
        item.addEventListener('click', (e) => {
            if (e.target.tagName !== 'INPUT') {
                const radio = item.querySelector('input[type="radio"]');
                if (radio) {
                    radio.checked = true;
                    // Visual feedback
                    document.querySelectorAll('.option-item').forEach(opt => {
                        opt.style.background = 'white';
                        opt.style.borderColor = 'var(--border)';
                    });
                    item.style.background = 'rgba(0, 101, 255, 0.05)';
                    item.style.borderColor = 'var(--primary)';
                }
            }
        });
    });
    
    // Chat input enhancement
    const chatInput = document.getElementById('chat-input');
    const btnSendMessage = document.getElementById('btn-send-message');
    if (chatInput && btnSendMessage) {
        chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                btnSendMessage.click();
            }
        });
        
        chatInput.addEventListener('input', () => {
            btnSendMessage.disabled = chatInput.value.trim().length === 0;
        });
    }
}

// Setup new features - DISABLED for now
function setupNewFeatures_DISABLED() {
    try {
        // Certificate download
        const btnDownloadCertificate = document.getElementById('btn-download-certificate');
        if (btnDownloadCertificate) {
            btnDownloadCertificate.addEventListener('click', async () => {
                try {
                    const userName = localStorage.getItem('currentUserName') || 'User';
                    const userEmail = localStorage.getItem('currentUserEmail') || '';
                    
                    if (window.CertificateGenerator) {
                        const generator = new CertificateGenerator();
                        await generator.createAndDownload(userName, userEmail);
                        
                        // Pulse animation
                        if (window.tooltipSystem) {
                            window.tooltipSystem.bounce(btnDownloadCertificate);
                        }
                    }
                } catch (error) {
                    console.error('Certificate error:', error);
                }
            });
        }
    } catch (error) {
        console.error('Setup features error:', error);
    }
    
    try {
        // Social share buttons
        const btnShareLinkedIn = document.getElementById('btn-share-linkedin');
        const btnShareFacebook = document.getElementById('btn-share-facebook');
        const btnShareTwitter = document.getElementById('btn-share-twitter');
        
        if (btnShareLinkedIn && window.socialShare) {
            btnShareLinkedIn.addEventListener('click', () => {
                window.socialShare.shareToLinkedIn();
            });
        }
        
        if (btnShareFacebook && window.socialShare) {
            btnShareFacebook.addEventListener('click', () => {
                const score = localStorage.getItem('quizScore') || '7/10';
                window.socialShare.shareToFacebook(`🎉 I just completed the TryHire.AI Professional Assessment with a score of ${score}!`);
            });
        }
        
        if (btnShareTwitter && window.socialShare) {
            btnShareTwitter.addEventListener('click', () => {
                const score = localStorage.getItem('quizScore') || '7/10';
                window.socialShare.shareToTwitter(`🎉 I scored ${score} on the TryHire.AI Assessment!`);
            });
        }
    } catch (error) {
        console.error('Social share setup error:', error);
    }
    
    try {
        // Display achievements on success page
        function displayAchievements() {
            try {
                const achievementsList = document.getElementById('achievements-list');
                if (!achievementsList || !window.achievementSystem) return;
                
                const achievements = window.achievementSystem.getAllAchievements();
                const unlocked = achievements.filter(a => a.unlocked);
                
                achievementsList.innerHTML = unlocked.map(achievement => `
                    <div style="background: var(--primary); color: white; padding: 1rem; border-radius: 0.75rem; min-width: 100px; text-align: center; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
                        <div style="font-size: 2.5rem; margin-bottom: 0.5rem;">${achievement.icon}</div>
                        <div style="font-size: 0.875rem; font-weight: 600; margin-bottom: 0.25rem;">${achievement.name}</div>
                        <div style="font-size: 0.75rem; opacity: 0.9;">${achievement.description}</div>
                    </div>
                `).join('');
            } catch (error) {
                console.error('Display achievements error:', error);
            }
        }
        
        // Display total time on success page
        function displayCompletionTime() {
            try {
                const totalTimeDisplay = document.getElementById('total-time-display');
                if (!totalTimeDisplay || !window.progressTracker) return;
                
                const totalTime = window.progressTracker.getTotalTime();
                totalTimeDisplay.textContent = window.progressTracker.formatTime(totalTime);
            } catch (error) {
                console.error('Display time error:', error);
            }
        }
        
        // Update displays when success page is shown
        const successPage = document.getElementById('page-success');
        if (successPage) {
            const observer = new MutationObserver((mutations) => {
                mutations.forEach((mutation) => {
                    if (!mutation.target.classList.contains('hidden')) {
                        displayAchievements();
                        displayCompletionTime();
                    }
                });
            });
            
            observer.observe(successPage, {
                attributes: true,
                attributeFilter: ['class']
            });
        }
    } catch (error) {
        console.error('Success page setup error:', error);
    }
    
    // Tooltips disabled
}

function addTooltips_DISABLED() {
    // Add tooltip data attributes
    const tooltips = {
        'btn-begin-challenge': 'Start your professional assessment journey',
        'btn-quiz-submit': 'Submit your answers to see results',
        'btn-essay-pass': 'Submit your essay response',
        'btn-psychology-pass': 'Complete the psychology assessment',
        'btn-chat-pass': 'Complete the AI interview',
        'login-btn': 'Sign in to save your progress',
        'btn-download-certificate': 'Download your completion certificate'
    };
    
    Object.keys(tooltips).forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            element.setAttribute('data-tooltip', tooltips[id]);
        }
    });
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', init);

function setATSButtonState(state) {
    const button = document.getElementById('btn-run-ats');
    if (!button) {
        console.warn('setATSButtonState: button not found');
        return;
    }
    button.dataset.state = state;
    switch (state) {
        case 'loading':
            button.disabled = true;
            button.textContent = 'Checking…';
            button.style.cursor = 'not-allowed';
            button.style.opacity = '0.6';
            break;
        case 'continue':
            button.disabled = false;
            button.textContent = 'Submit & Continue';
            button.style.cursor = 'pointer';
            button.style.opacity = '1';
            break;
        case 'retry':
            button.disabled = false;
            button.textContent = 'Submit Again';
            button.style.cursor = 'pointer';
            button.style.opacity = '1';
            break;
        case 'finalizing':
            button.disabled = true;
            button.textContent = 'Finishing…';
            button.style.cursor = 'not-allowed';
            button.style.opacity = '0.6';
            break;
        default:
            button.disabled = false;
            button.textContent = 'Submit';
            button.style.cursor = 'pointer';
            button.style.opacity = '1';
            break;
    }
    console.log('Button state set to:', state, { disabled: button.disabled, text: button.textContent });
}

function finalizeResumeStageSubmission() {
    if (!latestATSResult) {
        alert('Run the ATS screening first to generate a score.');
        setATSButtonState('analyze');
        return;
    }
    if (latestATSResult.score < latestATSResult.threshold) {
        alert('Improve your resume based on the suggestions, then re-run ATS screening to reach the target score.');
        setATSButtonState('retry');
        return;
    }
    const profession = latestATSResult.profession || '';
    const professionLabel = profession || 'selected profession';
    
    // Save profession for use in quiz stage
    if (profession) {
        saveSelectedProfession(profession);
    }
    const resumeUpload = document.getElementById('resume-upload');
    const resumeFile = resumeUpload && resumeUpload.files ? resumeUpload.files[0] : null;

    const summaryParts = [
        `ATS score ${latestATSResult.score}% (target ${latestATSResult.threshold}%).`
    ];
    if (latestATSResult.mustHaveMissing && latestATSResult.mustHaveMissing.length) {
        summaryParts.push(`Add required keywords: ${latestATSResult.mustHaveMissing.slice(0, 5).join(', ')}${latestATSResult.mustHaveMissing.length > 5 ? '…' : ''}.`);
    } else {
        summaryParts.push('All must-have keywords from the ATS checklist are present.');
    }
    if (latestATSResult.missingKeywords && latestATSResult.missingKeywords.length) {
        summaryParts.push(`Recommended additions: ${latestATSResult.missingKeywords.slice(0, 6).join(', ')}${latestATSResult.missingKeywords.length > 6 ? '…' : ''}.`);
    }

    const combinedScore = evaluateResumeScore(resumeFile, profession, latestATSResult.score);

    handleStageResult(true, 'resume', {
        score: combinedScore,
        summary: `Resume for ${professionLabel}. ${summaryParts.join(' ')}`,
        latestScore: {
            value: latestATSResult.score,
            outOf: 100,
            display: `${latestATSResult.score}/100`,
            passed: latestATSResult.score >= latestATSResult.threshold,
            status: latestATSResult.score >= latestATSResult.threshold ? 'ATS Ready' : 'Needs improvement'
        }
    });

    latestATSResult = null;
    resetATSResults();
    setATSButtonState('analyze');
}

function handleATSButtonClick(e) {
    e.preventDefault();
    e.stopPropagation();
    
    const button = document.getElementById('btn-run-ats');
    if (!button) {
        console.error('Submit button not found');
        return;
    }
    
    console.log('Submit button clicked');
    const state = button.dataset.state || 'analyze';

    if (state === 'loading' || state === 'finalizing') {
        console.log('Button is in loading/finalizing state, ignoring click');
        return;
    }

    if (state === 'continue') {
        console.log('Continuing to finalize submission');
        setATSButtonState('finalizing');
        finalizeResumeStageSubmission();
        return;
    }

    console.log('Starting ATS analysis');
    runATSAnalysis();
}
