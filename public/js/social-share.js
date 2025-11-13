// Social Media Share Feature
// Allows users to share their achievements

class SocialShare {
    constructor() {
        this.shareUrls = {
            facebook: 'https://www.facebook.com/sharer/sharer.php?u=',
            twitter: 'https://twitter.com/intent/tweet?text=',
            linkedin: 'https://www.linkedin.com/sharing/share-offsite/?url=',
            line: 'https://social-plugins.line.me/lineit/share?url='
        };
    }

    shareToFacebook(text, url = window.location.href) {
        const shareUrl = this.shareUrls.facebook + encodeURIComponent(url);
        window.open(shareUrl, '_blank', 'width=600,height=400');
    }

    shareToTwitter(text, url = window.location.href) {
        const shareUrl = this.shareUrls.twitter + encodeURIComponent(text + ' ' + url);
        window.open(shareUrl, '_blank', 'width=600,height=400');
    }

    shareToLinkedIn(url = window.location.href) {
        const shareUrl = this.shareUrls.linkedin + encodeURIComponent(url);
        window.open(shareUrl, '_blank', 'width=600,height=400');
    }

    shareToLine(text, url = window.location.href) {
        const shareUrl = this.shareUrls.line + encodeURIComponent(url);
        window.open(shareUrl, '_blank', 'width=600,height=400');
    }

    async copyLink() {
        try {
            await navigator.clipboard.writeText(window.location.href);
            this.showCopyNotification();
        } catch (err) {
            console.error('Failed to copy:', err);
        }
    }

    showCopyNotification() {
        const notification = document.createElement('div');
        notification.textContent = 'Link copied to clipboard!';
        notification.style.cssText = `
            position: fixed;
            bottom: 2rem;
            left: 50%;
            transform: translateX(-50%);
            background: #10B981;
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 0.5rem;
            font-weight: 600;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            z-index: 10000;
            animation: slideUpFade 0.3s ease-out;
        `;

        document.body.appendChild(notification);
        setTimeout(() => {
            notification.style.animation = 'slideDownFade 0.3s ease-in';
            setTimeout(() => notification.remove(), 300);
        }, 2000);
    }

    createShareButton(platform, score) {
        const messages = {
            facebook: `🎉 I just completed the TryHire.AI Professional Assessment! #TryHierAI #CareerReady`,
            twitter: `🎉 I scored ${score} on @TryHierAI Professional Assessment! Ready for the job market! #CareerReady`,
            linkedin: `I'm excited to share that I've completed the TryHire.AI Professional Assessment Platform!`,
            line: `🎉 ผมเพิ่งทำ TryHire.AI Assessment เสร็จแล้ว!`
        };

        return {
            platform,
            message: messages[platform],
            action: () => {
                switch(platform) {
                    case 'facebook':
                        this.shareToFacebook(messages[platform]);
                        break;
                    case 'twitter':
                        this.shareToTwitter(messages[platform]);
                        break;
                    case 'linkedin':
                        this.shareToLinkedIn();
                        break;
                    case 'line':
                        this.shareToLine(messages[platform]);
                        break;
                }
            }
        };
    }
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideUpFade {
        from {
            transform: translate(-50%, 20px);
            opacity: 0;
        }
        to {
            transform: translate(-50%, 0);
            opacity: 1;
        }
    }
    
    @keyframes slideDownFade {
        from {
            transform: translate(-50%, 0);
            opacity: 1;
        }
        to {
            transform: translate(-50%, 20px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Make globally available
window.socialShare = new SocialShare();

