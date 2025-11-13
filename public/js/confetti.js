// Confetti Animation Library - Lightweight and Beautiful
// Triggers when user passes a stage or completes assessment

class Confetti {
    constructor() {
        this.colors = ['#0065FF', '#0052CC', '#3385FF', '#10B981', '#263238', '#546e7a'];
        this.confettiCount = 150;
    }

    create() {
        const confettiContainer = document.createElement('div');
        confettiContainer.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            z-index: 9999;
            overflow: hidden;
        `;
        document.body.appendChild(confettiContainer);

        for (let i = 0; i < this.confettiCount; i++) {
            this.createPiece(confettiContainer);
        }

        // Remove after animation
        setTimeout(() => {
            confettiContainer.remove();
        }, 5000);
    }

    createPiece(container) {
        const piece = document.createElement('div');
        const color = this.colors[Math.floor(Math.random() * this.colors.length)];
        const size = Math.random() * 10 + 5;
        const left = Math.random() * 100;
        const delay = Math.random() * 3;
        const duration = Math.random() * 3 + 2;
        const rotation = Math.random() * 360;
        const swing = (Math.random() - 0.5) * 100;

        piece.style.cssText = `
            position: absolute;
            width: ${size}px;
            height: ${size}px;
            background: ${color};
            left: ${left}%;
            top: -10%;
            opacity: ${Math.random() * 0.5 + 0.5};
            transform: rotate(${rotation}deg);
            animation: confettiFall ${duration}s linear ${delay}s forwards;
        `;

        // Add keyframe animation
        if (!document.getElementById('confetti-styles')) {
            const style = document.createElement('style');
            style.id = 'confetti-styles';
            style.textContent = `
                @keyframes confettiFall {
                    0% {
                        transform: translateY(0) rotate(0deg);
                        opacity: 1;
                    }
                    100% {
                        transform: translateY(110vh) translateX(${swing}px) rotate(${rotation + 720}deg);
                        opacity: 0;
                    }
                }
            `;
            document.head.appendChild(style);
        }

        container.appendChild(piece);
    }

    celebrate() {
        this.create();
        // Add sound effect (optional)
        // this.playSound();
    }

    playSound() {
        // Optional: Add celebration sound
        const audio = new Audio('/sounds/celebration.mp3');
        audio.volume = 0.3;
        audio.play().catch(() => {});
    }
}

// Make it globally available
window.Confetti = Confetti;

// Helper function to trigger confetti
window.triggerConfetti = function() {
    const confetti = new Confetti();
    confetti.celebrate();
};

