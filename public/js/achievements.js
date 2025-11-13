// Achievement & Badges System
// Tracks user progress and awards badges

class AchievementSystem {
    constructor() {
        this.achievements = {
            'first_login': {
                id: 'first_login',
                name: 'Welcome Aboard',
                description: 'Created an account',
                icon: '✓',
                unlocked: false
            },
            'resume_master': {
                id: 'resume_master',
                name: 'Resume Master',
                description: 'Passed Resume Stage',
                icon: '1',
                unlocked: false
            },
            'quiz_champion': {
                id: 'quiz_champion',
                name: 'Quiz Champion',
                description: 'Scored 70% or higher on MCQ',
                icon: '2',
                unlocked: false
            },
            'perfect_score': {
                id: 'perfect_score',
                name: 'Perfect Score',
                description: 'Got 100% on MCQ',
                icon: '3',
                unlocked: false
            },
            'essay_expert': {
                id: 'essay_expert',
                name: 'Essay Expert',
                description: 'Passed Essay Stage',
                icon: '4',
                unlocked: false
            },
            'psycho_analyst': {
                id: 'psycho_analyst',
                name: 'Self-Aware',
                description: 'Completed Psychology Assessment',
                icon: '5',
                unlocked: false
            },
            'chat_master': {
                id: 'chat_master',
                name: 'Great Communicator',
                description: 'Completed AI Interview',
                icon: '6',
                unlocked: false
            },
            'completion_hero': {
                id: 'completion_hero',
                name: 'Assessment Hero',
                description: 'Completed all 5 stages',
                icon: '★',
                unlocked: false
            },
            'speed_runner': {
                id: 'speed_runner',
                name: 'Speed Runner',
                description: 'Completed assessment in under 30 minutes',
                icon: '⚙',
                unlocked: false
            },
            'persistent': {
                id: 'persistent',
                name: 'Never Give Up',
                description: 'Retried a stage after failing',
                icon: '↻',
                unlocked: false
            }
        };
        
        this.loadProgress();
    }

    loadProgress() {
        const saved = localStorage.getItem('achievements');
        if (saved) {
            const savedAchievements = JSON.parse(saved);
            Object.keys(savedAchievements).forEach(key => {
                if (this.achievements[key]) {
                    this.achievements[key].unlocked = savedAchievements[key].unlocked;
                }
            });
        }
    }

    saveProgress() {
        localStorage.setItem('achievements', JSON.stringify(this.achievements));
    }

    unlock(achievementId) {
        if (!this.achievements[achievementId]) return;
        
        if (!this.achievements[achievementId].unlocked) {
            this.achievements[achievementId].unlocked = true;
            this.saveProgress();
            this.showNotification(this.achievements[achievementId]);
        }
    }

    showNotification(achievement) {
        const notification = document.createElement('div');
        notification.className = 'achievement-notification';
        notification.innerHTML = `
            <div class="achievement-icon">${achievement.icon}</div>
            <div class="achievement-info">
                <div class="achievement-title">Achievement Unlocked!</div>
                <div class="achievement-name">${achievement.name}</div>
                <div class="achievement-desc">${achievement.description}</div>
            </div>
        `;
        
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: var(--primary);
            color: white;
            padding: 1.5rem;
            border-radius: 12px;
            box-shadow: 0 10px 40px rgba(0, 101, 255, 0.4);
            display: flex;
            align-items: center;
            gap: 1rem;
            z-index: 10000;
            animation: slideInRight 0.5s ease-out, slideOutRight 0.5s ease-in 3.5s forwards;
            max-width: 350px;
        `;
        
        document.body.appendChild(notification);
        
        // Play sound
        this.playSound();
        
        setTimeout(() => {
            notification.remove();
        }, 4000);
    }

    playSound() {
        // Create achievement sound
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = 523.25; // C5
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.5);
    }

    getUnlockedCount() {
        return Object.values(this.achievements).filter(a => a.unlocked).length;
    }

    getTotalCount() {
        return Object.keys(this.achievements).length;
    }

    getProgress() {
        return (this.getUnlockedCount() / this.getTotalCount()) * 100;
    }

    getAllAchievements() {
        return Object.values(this.achievements);
    }
}

// Add CSS for animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
    
    .achievement-icon {
        font-size: 3rem;
        line-height: 1;
    }
    
    .achievement-info {
        flex: 1;
    }
    
    .achievement-title {
        font-size: 0.75rem;
        opacity: 0.9;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        margin-bottom: 0.25rem;
    }
    
    .achievement-name {
        font-size: 1.125rem;
        font-weight: 700;
        margin-bottom: 0.25rem;
    }
    
    .achievement-desc {
        font-size: 0.875rem;
        opacity: 0.9;
    }
`;
document.head.appendChild(style);

// Initialize global achievement system
window.achievementSystem = new AchievementSystem();

