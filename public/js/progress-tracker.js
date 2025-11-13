// Advanced Progress Tracker with Visual Effects

class ProgressTracker {
    constructor() {
        this.startTime = null;
        this.stageStartTimes = {};
        this.stageDurations = {};
        this.loadProgress();
    }

    loadProgress() {
        const saved = localStorage.getItem('progressTracker');
        if (saved) {
            const data = JSON.parse(saved);
            this.startTime = data.startTime;
            this.stageStartTimes = data.stageStartTimes || {};
            this.stageDurations = data.stageDurations || {};
        }
    }

    saveProgress() {
        localStorage.setItem('progressTracker', JSON.stringify({
            startTime: this.startTime,
            stageStartTimes: this.stageStartTimes,
            stageDurations: this.stageDurations
        }));
    }

    start() {
        if (!this.startTime) {
            this.startTime = Date.now();
            this.saveProgress();
        }
    }

    startStage(stageId) {
        this.stageStartTimes[stageId] = Date.now();
        this.saveProgress();
    }

    completeStage(stageId) {
        if (this.stageStartTimes[stageId]) {
            const duration = Date.now() - this.stageStartTimes[stageId];
            this.stageDurations[stageId] = duration;
            this.saveProgress();
        }
    }

    getTotalTime() {
        if (!this.startTime) return 0;
        return Date.now() - this.startTime;
    }

    getStageTime(stageId) {
        return this.stageDurations[stageId] || 0;
    }

    formatTime(ms) {
        const seconds = Math.floor(ms / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        
        if (hours > 0) {
            return `${hours}h ${minutes % 60}m`;
        } else if (minutes > 0) {
            return `${minutes}m ${seconds % 60}s`;
        } else {
            return `${seconds}s`;
        }
    }

    reset() {
        this.startTime = null;
        this.stageStartTimes = {};
        this.stageDurations = {};
        localStorage.removeItem('progressTracker');
    }

    // Create circular progress indicator
    createCircularProgress(percentage, label) {
        const size = 120;
        const strokeWidth = 8;
        const radius = (size - strokeWidth) / 2;
        const circumference = radius * 2 * Math.PI;
        const offset = circumference - (percentage / 100) * circumference;

        return `
            <div class="circular-progress" style="position: relative; width: ${size}px; height: ${size}px; margin: 0 auto;">
                <svg width="${size}" height="${size}" style="transform: rotate(-90deg);">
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
                        stroke="url(#gradient)"
                        stroke-width="${strokeWidth}"
                        stroke-dasharray="${circumference}"
                        stroke-dashoffset="${offset}"
                        stroke-linecap="round"
                        style="transition: stroke-dashoffset 1s ease;"
                    />
                    <defs>
                        <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" style="stop-color:#0065FF;stop-opacity:1" />
                            <stop offset="100%" style="stop-color:#0052CC;stop-opacity:1" />
                        </linearGradient>
                    </defs>
                </svg>
                <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); text-align: center;">
                    <div style="font-size: 2rem; font-weight: 700; color: #0065FF;">${Math.round(percentage)}%</div>
                    <div style="font-size: 0.75rem; color: #6B7280; margin-top: 0.25rem;">${label}</div>
                </div>
            </div>
        `;
    }
}

// Initialize global progress tracker
window.progressTracker = new ProgressTracker();

