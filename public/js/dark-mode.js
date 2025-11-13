// Dark Mode Toggle with smooth transitions

class DarkMode {
    constructor() {
        this.isDark = false;
        this.loadPreference();
        this.init();
    }

    loadPreference() {
        const saved = localStorage.getItem('darkMode');
        if (saved !== null) {
            this.isDark = saved === 'true';
        } else {
            // Auto-detect system preference
            this.isDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        }
    }

    savePreference() {
        localStorage.setItem('darkMode', this.isDark.toString());
    }

    init() {
        // Add dark mode styles
        if (!document.getElementById('dark-mode-styles')) {
            const style = document.createElement('style');
            style.id = 'dark-mode-styles';
            style.textContent = `
                body {
                    transition: background-color 0.3s ease, color 0.3s ease;
                }
                
                body.dark-mode {
                    --bg-primary: #1F2937;
                    --bg-secondary: #111827;
                    --bg-tertiary: #374151;
                    --text-primary: #F9FAFB;
                    --text-secondary: #D1D5DB;
                    --border: #4B5563;
                    --shadow: rgba(0, 0, 0, 0.5);
                    --shadow-xl: 0 20px 25px -5px rgba(0, 0, 0, 0.5);
                    background: #1F2937;
                    color: #F9FAFB;
                }
                
                body.dark-mode .modal-content,
                body.dark-mode .assessment-container-modern,
                body.dark-mode .card {
                    background: #374151;
                    color: #F9FAFB;
                }
                
                body.dark-mode input,
                body.dark-mode textarea,
                body.dark-mode select {
                    background: #1F2937;
                    color: #F9FAFB;
                    border-color: #4B5563;
                }
                
                body.dark-mode input::placeholder {
                    color: #9CA3AF;
                }
                
                body.dark-mode .btn-secondary {
                    background: #4B5563;
                    color: #F9FAFB;
                    border-color: #6B7280;
                }
                
                body.dark-mode .modal-tab:not(.active) {
                    color: #D1D5DB;
                }
                
                body.dark-mode .quiz-option:hover {
                    background: rgba(0, 101, 255, 0.1);
                }
                
                body.dark-mode .chat-bubble.bot-bubble {
                    background: #4B5563;
                }
                
                body.dark-mode .chat-bubble.user-bubble {
                    background: var(--primary);
                }
            `;
            document.head.appendChild(style);
        }

        // Apply initial state
        if (this.isDark) {
            document.body.classList.add('dark-mode');
        }

        // Create toggle button
        this.createToggleButton();
    }

    createToggleButton() {
        if (document.getElementById('dark-mode-toggle')) return;

        const toggle = document.createElement('button');
        toggle.id = 'dark-mode-toggle';
        toggle.innerHTML = this.isDark ? '◐' : '◑';
        toggle.title = 'Toggle Dark Mode';
        toggle.style.cssText = `
            position: fixed;
            bottom: 2rem;
            right: 2rem;
            width: 56px;
            height: 56px;
            border-radius: 50%;
            border: none;
            background: var(--primary);
            color: white;
            font-size: 1.5rem;
            cursor: pointer;
            box-shadow: 0 8px 16px rgba(0, 101, 255, 0.3);
            z-index: 1000;
            transition: all 0.3s ease;
            display: flex;
            align-items: center;
            justify-content: center;
        `;

        toggle.addEventListener('mouseenter', () => {
            toggle.style.transform = 'scale(1.1)';
            toggle.style.boxShadow = '0 12px 24px rgba(0, 101, 255, 0.4)';
        });

        toggle.addEventListener('mouseleave', () => {
            toggle.style.transform = 'scale(1)';
            toggle.style.boxShadow = '0 8px 16px rgba(0, 101, 255, 0.3)';
        });

        toggle.addEventListener('click', () => {
            this.toggle();
        });

        document.body.appendChild(toggle);
    }

    toggle() {
        this.isDark = !this.isDark;
        this.savePreference();
        
        if (this.isDark) {
            document.body.classList.add('dark-mode');
        } else {
            document.body.classList.remove('dark-mode');
        }

        // Update button icon
        const toggleBtn = document.getElementById('dark-mode-toggle');
        if (toggleBtn) {
            toggleBtn.innerHTML = this.isDark ? '◐' : '◑';
        }
    }
}

// Initialize dark mode
document.addEventListener('DOMContentLoaded', () => {
    window.darkMode = new DarkMode();
});

