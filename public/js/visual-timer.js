// Enhanced Visual Timer with effects

class VisualTimer {
    constructor(elementId) {
        this.element = document.getElementById(elementId);
        this.isWarning = false;
        this.isCritical = false;
    }

    update(timeRemaining) {
        if (!this.element) return;

        const minutes = Math.floor(timeRemaining / 60);
        const seconds = timeRemaining % 60;
        this.element.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;

        // Visual effects based on time remaining
        if (timeRemaining <= 60 && !this.isCritical) {
            this.isCritical = true;
            this.element.style.color = '#EF4444';
            this.element.style.animation = 'pulse 1s infinite';
            this.element.style.fontSize = '2rem';
            this.element.style.fontWeight = '800';
        } else if (timeRemaining <= 180 && !this.isWarning) {
            this.isWarning = true;
            this.element.style.color = '#F59E0B';
            this.element.style.fontWeight = '700';
        }

        // Flash effect when very low
        if (timeRemaining <= 10) {
            this.element.style.animation = 'flash 0.5s infinite';
        }
    }

    reset() {
        if (!this.element) return;
        this.element.style.color = '';
        this.element.style.animation = '';
        this.element.style.fontSize = '';
        this.element.style.fontWeight = '';
        this.isWarning = false;
        this.isCritical = false;
    }

    createProgressRing(timeRemaining, totalTime) {
        const percentage = (timeRemaining / totalTime) * 100;
        const size = 60;
        const strokeWidth = 6;
        const radius = (size - strokeWidth) / 2;
        const circumference = radius * 2 * Math.PI;
        const offset = circumference - (percentage / 100) * circumference;

        let color = '#0065FF';
        if (timeRemaining <= 60) {
            color = '#EF4444';
        } else if (timeRemaining <= 180) {
            color = '#F59E0B';
        }

        return `
            <svg width="${size}" height="${size}" style="transform: rotate(-90deg); margin-right: 0.5rem;">
                <circle
                    cx="${size / 2}"
                    cy="${size / 2}"
                    r="${radius}"
                    fill="none"
                    stroke="#E5E7EB"
                    stroke-width="${strokeWidth}"
                />
                <circle
                    cx="${size / 2}"
                    cy="${size / 2}"
                    r="${radius}"
                    fill="none"
                    stroke="${color}"
                    stroke-width="${strokeWidth}"
                    stroke-dasharray="${circumference}"
                    stroke-dashoffset="${offset}"
                    stroke-linecap="round"
                    style="transition: stroke-dashoffset 1s linear, stroke 0.3s;"
                />
            </svg>
        `;
    }
}

// Add animation styles
const style = document.createElement('style');
style.textContent = `
    @keyframes flash {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.3; }
    }
`;
document.head.appendChild(style);

// Make globally available
window.VisualTimer = VisualTimer;

