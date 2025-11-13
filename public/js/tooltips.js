// Interactive Tooltips and Micro-interactions

class TooltipSystem {
    constructor() {
        this.init();
    }

    init() {
        // Add tooltip styles
        if (!document.getElementById('tooltip-styles')) {
            const style = document.createElement('style');
            style.id = 'tooltip-styles';
            style.textContent = `
                .tooltip {
                    position: absolute;
                    background: #1F2937;
                    color: white;
                    padding: 0.5rem 0.75rem;
                    border-radius: 0.5rem;
                    font-size: 0.875rem;
                    z-index: 10000;
                    pointer-events: none;
                    opacity: 0;
                    transition: opacity 0.2s;
                    white-space: nowrap;
                    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
                }
                
                .tooltip.visible {
                    opacity: 1;
                }
                
                .tooltip::after {
                    content: '';
                    position: absolute;
                    bottom: -5px;
                    left: 50%;
                    transform: translateX(-50%);
                    width: 0;
                    height: 0;
                    border-left: 5px solid transparent;
                    border-right: 5px solid transparent;
                    border-top: 5px solid #1F2937;
                }
                
                /* Pulse animation for important buttons */
                @keyframes pulse {
                    0%, 100% {
                        transform: scale(1);
                        box-shadow: 0 0 0 0 rgba(0, 101, 255, 0.7);
                    }
                    50% {
                        transform: scale(1.05);
                        box-shadow: 0 0 0 10px rgba(0, 101, 255, 0);
                    }
                }
                
                .pulse {
                    animation: pulse 2s infinite;
                }
                
                /* Shake animation for errors */
                @keyframes shake {
                    0%, 100% { transform: translateX(0); }
                    10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
                    20%, 40%, 60%, 80% { transform: translateX(5px); }
                }
                
                .shake {
                    animation: shake 0.5s;
                }
                
                /* Bounce animation for success */
                @keyframes bounce {
                    0%, 20%, 50%, 80%, 100% { transform: translateY(0); }
                    40% { transform: translateY(-20px); }
                    60% { transform: translateY(-10px); }
                }
                
                .bounce {
                    animation: bounce 0.6s;
                }
            `;
            document.head.appendChild(style);
        }

        // Setup tooltips
        this.setupTooltips();
    }

    setupTooltips() {
        document.addEventListener('DOMContentLoaded', () => {
            // Add tooltips to elements with data-tooltip attribute
            document.querySelectorAll('[data-tooltip]').forEach(element => {
                element.addEventListener('mouseenter', (e) => {
                    this.show(element, element.getAttribute('data-tooltip'));
                });
                
                element.addEventListener('mouseleave', () => {
                    this.hide();
                });
            });
        });
    }

    show(element, text) {
        const tooltip = document.createElement('div');
        tooltip.className = 'tooltip';
        tooltip.id = 'active-tooltip';
        tooltip.textContent = text;
        document.body.appendChild(tooltip);

        const rect = element.getBoundingClientRect();
        tooltip.style.left = `${rect.left + rect.width / 2}px`;
        tooltip.style.top = `${rect.top - tooltip.offsetHeight - 10}px`;
        tooltip.style.transform = 'translateX(-50%)';

        setTimeout(() => {
            tooltip.classList.add('visible');
        }, 10);
    }

    hide() {
        const tooltip = document.getElementById('active-tooltip');
        if (tooltip) {
            tooltip.classList.remove('visible');
            setTimeout(() => tooltip.remove(), 200);
        }
    }

    addPulse(element) {
        element.classList.add('pulse');
    }

    removePulse(element) {
        element.classList.remove('pulse');
    }

    shake(element) {
        element.classList.add('shake');
        setTimeout(() => {
            element.classList.remove('shake');
        }, 500);
    }

    bounce(element) {
        element.classList.add('bounce');
        setTimeout(() => {
            element.classList.remove('bounce');
        }, 600);
    }
}

// Initialize tooltip system
window.tooltipSystem = new TooltipSystem();

