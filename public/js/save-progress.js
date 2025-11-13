// Auto-Save Progress Feature
// Automatically saves user progress and allows resume

class SaveProgress {
    constructor() {
        this.storageKey = 'assessment_progress';
        this.autoSaveInterval = 30000; // Auto-save every 30 seconds
        this.init();
    }

    init() {
        // Auto-save interval
        setInterval(() => {
            this.autoSave();
        }, this.autoSaveInterval);

        // Save before page unload
        window.addEventListener('beforeunload', () => {
            this.autoSave();
        });
    }

    autoSave() {
        const progress = this.getCurrentProgress();
        localStorage.setItem(this.storageKey, JSON.stringify(progress));
        this.showSaveIndicator();
    }

    getCurrentProgress() {
        return {
            currentStage: window.currentStage || 1,
            timestamp: Date.now(),
            quizAnswers: window.quizAnswers || {},
            quizScore: localStorage.getItem('quizScore'),
            essayContent: document.getElementById('essay-q1')?.value || '',
            psychologyAnswers: this.getPsychologyAnswers(),
            chatMessages: this.getChatMessages(),
            stagesCompleted: this.getCompletedStages()
        };
    }

    getPsychologyAnswers() {
        const answers = {};
        ['psych-q1', 'psych-q2', 'psych-q3'].forEach(name => {
            const selected = document.querySelector(`input[name="${name}"]:checked`);
            if (selected) {
                answers[name] = selected.value;
            }
        });
        return answers;
    }

    getChatMessages() {
        const messages = [];
        document.querySelectorAll('.chat-bubble.user').forEach(bubble => {
            const text = bubble.querySelector('.chat-message')?.textContent;
            if (text) messages.push(text);
        });
        return messages;
    }

    getCompletedStages() {
        const completed = [];
        for (let i = 1; i <= 5; i++) {
            if (localStorage.getItem(`stage_${i}_completed`) === 'true') {
                completed.push(i);
            }
        }
        return completed;
    }

    loadProgress() {
        const saved = localStorage.getItem(this.storageKey);
        if (!saved) return null;
        
        try {
            return JSON.parse(saved);
        } catch (error) {
            console.error('Failed to load progress:', error);
            return null;
        }
    }

    restoreProgress(progress) {
        if (!progress) return false;

        // Restore quiz answers
        if (progress.quizAnswers) {
            window.quizAnswers = progress.quizAnswers;
        }

        // Restore essay content
        if (progress.essayContent) {
            const essayTextarea = document.getElementById('essay-q1');
            if (essayTextarea) {
                essayTextarea.value = progress.essayContent;
            }
        }

        // Restore psychology answers
        if (progress.psychologyAnswers) {
            Object.keys(progress.psychologyAnswers).forEach(name => {
                const radio = document.querySelector(`input[name="${name}"][value="${progress.psychologyAnswers[name]}"]`);
                if (radio) {
                    radio.checked = true;
                }
            });
        }

        return true;
    }

    showSaveIndicator() {
        // Show subtle save indicator
        let indicator = document.getElementById('save-indicator');
        if (!indicator) {
            indicator = document.createElement('div');
            indicator.id = 'save-indicator';
            indicator.textContent = '💾 Saved';
            indicator.style.cssText = `
                position: fixed;
                bottom: 2rem;
                left: 2rem;
                background: #10B981;
                color: white;
                padding: 0.5rem 1rem;
                border-radius: 0.5rem;
                font-size: 0.875rem;
                font-weight: 600;
                box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
                z-index: 9999;
                opacity: 0;
                transition: opacity 0.3s;
                pointer-events: none;
            `;
            document.body.appendChild(indicator);
        }

        indicator.style.opacity = '1';
        setTimeout(() => {
            indicator.style.opacity = '0';
        }, 2000);
    }

    showRestorePrompt() {
        const progress = this.loadProgress();
        if (!progress) return;

        const timeSinceLastSave = Date.now() - progress.timestamp;
        const hoursSince = Math.floor(timeSinceLastSave / (1000 * 60 * 60));
        const minutesSince = Math.floor((timeSinceLastSave % (1000 * 60 * 60)) / (1000 * 60));

        let timeText = '';
        if (hoursSince > 0) {
            timeText = `${hoursSince} hour${hoursSince > 1 ? 's' : ''} ago`;
        } else if (minutesSince > 0) {
            timeText = `${minutesSince} minute${minutesSince > 1 ? 's' : ''} ago`;
        } else {
            timeText = 'just now';
        }

        const modal = document.createElement('div');
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.6);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 10001;
            animation: fadeIn 0.3s;
        `;

        modal.innerHTML = `
            <div style="background: white; padding: 2rem; border-radius: 1rem; max-width: 400px; text-align: center; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.3);">
                <div style="font-size: 3rem; margin-bottom: 1rem;">💾</div>
                <h3 style="font-size: 1.5rem; font-weight: 700; margin-bottom: 0.5rem; color: #1F2937;">Continue Your Progress?</h3>
                <p style="color: #6B7280; margin-bottom: 1.5rem;">We found your saved progress from ${timeText}. Would you like to continue where you left off?</p>
                <div style="display: flex; gap: 1rem; justify-content: center;">
                    <button id="restore-no" style="padding: 0.75rem 1.5rem; background: #E5E7EB; border: none; border-radius: 0.5rem; cursor: pointer; font-weight: 600; color: #374151;">Start Fresh</button>
                    <button id="restore-yes" style="padding: 0.75rem 1.5rem; background: #0065FF; color: white; border: none; border-radius: 0.5rem; cursor: pointer; font-weight: 600;">Continue</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        document.getElementById('restore-yes').addEventListener('click', () => {
            this.restoreProgress(progress);
            if (window.goToStage && progress.currentStage) {
                window.goToStage(progress.currentStage);
            }
            modal.remove();
        });

        document.getElementById('restore-no').addEventListener('click', () => {
            localStorage.removeItem(this.storageKey);
            modal.remove();
        });
    }

    clearProgress() {
        localStorage.removeItem(this.storageKey);
    }
}

// Initialize save progress system
window.saveProgress = new SaveProgress();

