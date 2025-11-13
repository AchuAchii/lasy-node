// Smooth Page Transitions

class PageTransitions {
    constructor() {
        this.init();
    }

    init() {
        const style = document.createElement('style');
        style.textContent = `
            .page-transition-enter {
                animation: pageEnter 0.4s ease-out;
            }
            
            .page-transition-exit {
                animation: pageExit 0.3s ease-in;
            }
            
            @keyframes pageEnter {
                from {
                    opacity: 0;
                    transform: translateY(20px) scale(0.98);
                }
                to {
                    opacity: 1;
                    transform: translateY(0) scale(1);
                }
            }
            
            @keyframes pageExit {
                from {
                    opacity: 1;
                    transform: translateY(0) scale(1);
                }
                to {
                    opacity: 0;
                    transform: translateY(-20px) scale(0.98);
                }
            }
            
            /* Smooth scroll for entire page */
            html {
                scroll-behavior: smooth;
            }
            
            /* Stagger animation for lists */
            .stagger-item {
                opacity: 0;
                transform: translateY(20px);
                animation: staggerFadeIn 0.5s ease-out forwards;
            }
            
            @keyframes staggerFadeIn {
                to {
                    opacity: 1;
                    transform: translateY(0);
                }
            }
            
            /* Scale in animation for cards */
            .scale-in {
                animation: scaleIn 0.4s cubic-bezier(0.68, -0.55, 0.265, 1.55);
            }
            
            @keyframes scaleIn {
                from {
                    opacity: 0;
                    transform: scale(0.8);
                }
                to {
                    opacity: 1;
                    transform: scale(1);
                }
            }
            
            /* Slide animations */
            .slide-in-left {
                animation: slideInLeft 0.5s ease-out;
            }
            
            .slide-in-right {
                animation: slideInRight 0.5s ease-out;
            }
            
            @keyframes slideInLeft {
                from {
                    opacity: 0;
                    transform: translateX(-50px);
                }
                to {
                    opacity: 1;
                    transform: translateX(0);
                }
            }
            
            @keyframes slideInRight {
                from {
                    opacity: 0;
                    transform: translateX(50px);
                }
                to {
                    opacity: 1;
                    transform: translateX(0);
                }
            }
        `;
        document.head.appendChild(style);
    }

    animatePageEnter(pageElement) {
        if (pageElement) {
            pageElement.classList.add('page-transition-enter');
            setTimeout(() => {
                pageElement.classList.remove('page-transition-enter');
            }, 400);
        }
    }

    animatePageExit(pageElement, callback) {
        if (pageElement) {
            pageElement.classList.add('page-transition-exit');
            setTimeout(() => {
                pageElement.classList.remove('page-transition-exit');
                if (callback) callback();
            }, 300);
        } else if (callback) {
            callback();
        }
    }

    staggerElements(elements, delay = 100) {
        elements.forEach((element, index) => {
            element.classList.add('stagger-item');
            element.style.animationDelay = `${index * delay}ms`;
        });
    }
}

// Make globally available
window.pageTransitions = new PageTransitions();

