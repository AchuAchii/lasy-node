// Animated Stage Progress Bar - Shows at top of page during assessment

class StageProgressBar {
    constructor() {
        this.totalStages = 5;
        this.createProgressBar();
    }

    createProgressBar() {
        const progressBar = document.createElement('div');
        progressBar.id = 'stage-progress-bar';
        progressBar.style.cssText = `
            position: fixed;
            top: 70px;
            left: 0;
            width: 100%;
            height: 4px;
            background: #E5E7EB;
            z-index: 998;
            display: none;
        `;

        const progressFill = document.createElement('div');
        progressFill.id = 'stage-progress-fill';
        progressFill.style.cssText = `
            height: 100%;
            width: 0%;
            background: var(--primary);
            transition: width 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55);
            box-shadow: 0 0 10px rgba(0, 101, 255, 0.5);
        `;

        progressBar.appendChild(progressFill);
        document.body.appendChild(progressBar);
    }

    update(currentStage) {
        const progressBar = document.getElementById('stage-progress-bar');
        const progressFill = document.getElementById('stage-progress-fill');
        
        if (!progressBar || !progressFill) return;
        
        // Show progress bar when in assessment
        if (currentStage >= 1 && currentStage <= this.totalStages) {
            progressBar.style.display = 'block';
            const percentage = (currentStage / this.totalStages) * 100;
            progressFill.style.width = `${percentage}%`;
        } else {
            progressBar.style.display = 'none';
        }
    }

    hide() {
        const progressBar = document.getElementById('stage-progress-bar');
        if (progressBar) {
            progressBar.style.display = 'none';
        }
    }

    complete() {
        const progressFill = document.getElementById('stage-progress-fill');
        if (progressFill) {
            progressFill.style.width = '100%';
            setTimeout(() => {
                this.hide();
            }, 1000);
        }
    }
}

// Initialize
window.stageProgressBar = new StageProgressBar();

