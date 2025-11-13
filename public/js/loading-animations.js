// Beautiful Loading Animations

class LoadingAnimations {
    constructor() {
        this.init();
    }

    init() {
        // Add loading styles
        const style = document.createElement('style');
        style.textContent = `
            .loading-overlay {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(255, 255, 255, 0.95);
                backdrop-filter: blur(8px);
                display: flex;
                justify-content: center;
                align-items: center;
                z-index: 10002;
                animation: fadeIn 0.3s;
            }
            
            body.dark-mode .loading-overlay {
                background: rgba(31, 41, 55, 0.95);
            }
            
            .loading-spinner {
                width: 60px;
                height: 60px;
                border: 4px solid #E5E7EB;
                border-top: 4px solid #0065FF;
                border-radius: 50%;
                animation: spin 0.8s linear infinite;
            }
            
            .loading-text {
                margin-top: 1rem;
                color: #6B7280;
                font-weight: 600;
                animation: pulse 2s ease-in-out infinite;
            }
            
            @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
            }
            
            @keyframes fadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
            }
            
            .skeleton {
                background: linear-gradient(90deg, #F3F4F6 25%, #E5E7EB 50%, #F3F4F6 75%);
                background-size: 200% 100%;
                animation: skeleton-loading 1.5s ease-in-out infinite;
            }
            
            @keyframes skeleton-loading {
                0% { background-position: 200% 0; }
                100% { background-position: -200% 0; }
            }
            
            .fade-in {
                animation: fadeInUp 0.6s ease-out;
            }
            
            @keyframes fadeInUp {
                from {
                    opacity: 0;
                    transform: translateY(20px);
                }
                to {
                    opacity: 1;
                    transform: translateY(0);
                }
            }
        `;
        document.head.appendChild(style);
    }

    show(message = 'Loading...') {
        const overlay = document.createElement('div');
        overlay.className = 'loading-overlay';
        overlay.id = 'loading-overlay';
        overlay.innerHTML = `
            <div style="text-align: center;">
                <div class="loading-spinner"></div>
                <div class="loading-text">${message}</div>
            </div>
        `;
        document.body.appendChild(overlay);
    }

    hide() {
        const overlay = document.getElementById('loading-overlay');
        if (overlay) {
            overlay.style.animation = 'fadeOut 0.3s';
            setTimeout(() => overlay.remove(), 300);
        }
    }

    showSkeletonScreen(container) {
        if (!container) return;
        
        const skeleton = document.createElement('div');
        skeleton.className = 'skeleton-screen';
        skeleton.innerHTML = `
            <div style="padding: 2rem;">
                <div class="skeleton" style="height: 40px; border-radius: 0.5rem; margin-bottom: 1rem;"></div>
                <div class="skeleton" style="height: 20px; border-radius: 0.5rem; width: 70%; margin-bottom: 2rem;"></div>
                <div class="skeleton" style="height: 200px; border-radius: 0.5rem; margin-bottom: 1rem;"></div>
                <div class="skeleton" style="height: 150px; border-radius: 0.5rem;"></div>
            </div>
        `;
        container.appendChild(skeleton);
    }

    removeSkeletonScreen(container) {
        if (!container) return;
        const skeleton = container.querySelector('.skeleton-screen');
        if (skeleton) {
            skeleton.remove();
        }
    }
}

// Make globally available
window.loadingAnimations = new LoadingAnimations();

