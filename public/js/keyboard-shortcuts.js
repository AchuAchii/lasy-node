// Keyboard Shortcuts for better UX

class KeyboardShortcuts {
    constructor() {
        this.shortcuts = {
            'Escape': () => this.closeModals(),
            'Enter': (e) => this.handleEnter(e),
            'ArrowRight': () => this.nextStage(),
            'ArrowLeft': () => this.previousStage(),
            'd': (e) => this.toggleDarkMode(e),
            'a': (e) => this.toggleAchievements(e)
        };
        
        this.init();
    }

    init() {
        document.addEventListener('keydown', (e) => {
            // Don't trigger shortcuts when typing in input fields
            if (e.target.tagName === 'INPUT' || 
                e.target.tagName === 'TEXTAREA' || 
                e.target.tagName === 'SELECT') {
                return;
            }

            const handler = this.shortcuts[e.key];
            if (handler) {
                handler(e);
            }
        });

        // Show shortcuts help
        this.createShortcutsHelp();
    }

    closeModals() {
        // Close any open modal
        const modals = document.querySelectorAll('.modal.visible');
        modals.forEach(modal => modal.classList.remove('visible'));
        
        // Close login modal
        const loginModal = document.getElementById('login-modal');
        if (loginModal && loginModal.classList.contains('visible')) {
            loginModal.classList.remove('visible');
            document.body.style.overflow = '';
        }
    }

    handleEnter(e) {
        // Submit forms on Enter
        const activeElement = document.activeElement;
        if (activeElement && activeElement.form) {
            const submitBtn = activeElement.form.querySelector('button[type="submit"]');
            if (submitBtn && !submitBtn.disabled) {
                e.preventDefault();
                submitBtn.click();
            }
        }
    }

    nextStage() {
        if (window.currentStage && window.currentStage < 5 && window.goToStage) {
            // Only allow if current stage is completed
            const completed = localStorage.getItem(`stage_${window.currentStage}_completed`);
            if (completed === 'true') {
                window.goToStage(window.currentStage + 1);
            }
        }
    }

    previousStage() {
        if (window.currentStage && window.currentStage > 1 && window.goToStage) {
            window.goToStage(window.currentStage - 1);
        }
    }

    toggleDarkMode(e) {
        // Don't trigger if modifier key is pressed
        if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
        
        if (window.darkMode) {
            window.darkMode.toggle();
        }
    }

    toggleAchievements(e) {
        // Don't trigger if modifier key is pressed
        if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
        
        const achievementsModal = document.getElementById('achievements-modal');
        if (achievementsModal) {
            if (achievementsModal.classList.contains('visible')) {
                achievementsModal.classList.remove('visible');
            } else {
                achievementsModal.classList.add('visible');
                if (window.updateAchievementsModal) {
                    window.updateAchievementsModal();
                }
            }
        }
    }

    createShortcutsHelp() {
        const helpBtn = document.createElement('button');
        helpBtn.innerHTML = '⌨️';
        helpBtn.title = 'Keyboard Shortcuts (Click to view)';
        helpBtn.style.cssText = `
            position: fixed;
            bottom: 14rem;
            right: 2rem;
            width: 56px;
            height: 56px;
            border-radius: 50%;
            border: none;
            background: linear-gradient(135deg, #10B981 0%, #059669 100%);
            color: white;
            font-size: 1.5rem;
            cursor: pointer;
            box-shadow: 0 8px 16px rgba(16, 185, 129, 0.3);
            z-index: 999;
            transition: all 0.3s ease;
            display: flex;
            align-items: center;
            justify-content: center;
        `;

        helpBtn.addEventListener('click', () => {
            this.showShortcutsModal();
        });

        helpBtn.addEventListener('mouseenter', () => {
            helpBtn.style.transform = 'scale(1.1)';
        });

        helpBtn.addEventListener('mouseleave', () => {
            helpBtn.style.transform = 'scale(1)';
        });

        document.body.appendChild(helpBtn);
    }

    showShortcutsModal() {
        const modal = document.createElement('div');
        modal.className = 'modal visible';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 500px;">
                <button class="modal-close" onclick="this.closest('.modal').remove()">×</button>
                <h2 style="margin-bottom: 1rem;">⌨️ Keyboard Shortcuts</h2>
                <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                    <div style="display: flex; justify-content: space-between; padding: 0.75rem; background: #F3F4F6; border-radius: 0.5rem;">
                        <span>Close Modals</span>
                        <kbd style="background: white; padding: 0.25rem 0.5rem; border-radius: 0.25rem; font-family: monospace; border: 1px solid #D1D5DB;">Esc</kbd>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 0.75rem; background: #F3F4F6; border-radius: 0.5rem;">
                        <span>Toggle Dark Mode</span>
                        <kbd style="background: white; padding: 0.25rem 0.5rem; border-radius: 0.25rem; font-family: monospace; border: 1px solid #D1D5DB;">D</kbd>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 0.75rem; background: #F3F4F6; border-radius: 0.5rem;">
                        <span>View Achievements</span>
                        <kbd style="background: white; padding: 0.25rem 0.5rem; border-radius: 0.25rem; font-family: monospace; border: 1px solid #D1D5DB;">A</kbd>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 0.75rem; background: #F3F4F6; border-radius: 0.5rem;">
                        <span>Next Stage</span>
                        <kbd style="background: white; padding: 0.25rem 0.5rem; border-radius: 0.25rem; font-family: monospace; border: 1px solid #D1D5DB;">→</kbd>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 0.75rem; background: #F3F4F6; border-radius: 0.5rem;">
                        <span>Previous Stage</span>
                        <kbd style="background: white; padding: 0.25rem 0.5rem; border-radius: 0.25rem; font-family: monospace; border: 1px solid #D1D5DB;">←</kbd>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }
}

// Initialize keyboard shortcuts
document.addEventListener('DOMContentLoaded', () => {
    window.keyboardShortcuts = new KeyboardShortcuts();
});

