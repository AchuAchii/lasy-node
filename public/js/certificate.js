// Certificate Generator
// Creates a beautiful PDF certificate when user completes all stages

class CertificateGenerator {
    constructor() {
        this.canvasWidth = 1200;
        this.canvasHeight = 850;
    }

    async generate(userName, userEmail, completionDate, scores) {
        const canvas = document.createElement('canvas');
        canvas.width = this.canvasWidth;
        canvas.height = this.canvasHeight;
        const ctx = canvas.getContext('2d');

        // Draw certificate
        this.drawBackground(ctx);
        this.drawBorder(ctx);
        this.drawHeader(ctx);
        this.drawTitle(ctx);
        this.drawUserName(ctx, userName);
        this.drawCompletionText(ctx, completionDate);
        this.drawScores(ctx, scores);
        this.drawSignature(ctx);
        this.drawLogo(ctx);

        // Convert to image
        return canvas.toDataURL('image/png');
    }

    drawBackground(ctx) {
        // Gradient background
        const gradient = ctx.createLinearGradient(0, 0, this.canvasWidth, this.canvasHeight);
        gradient.addColorStop(0, '#F9FAFB');
        gradient.addColorStop(1, '#EEF2FF');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
    }

    drawBorder(ctx) {
        // Decorative border
        ctx.strokeStyle = '#0065FF';
        ctx.lineWidth = 8;
        ctx.strokeRect(40, 40, this.canvasWidth - 80, this.canvasHeight - 80);
        
        ctx.strokeStyle = '#0052CC';
        ctx.lineWidth = 2;
        ctx.strokeRect(50, 50, this.canvasWidth - 100, this.canvasHeight - 100);
    }

    drawHeader(ctx) {
        ctx.fillStyle = '#0065FF';
        ctx.font = 'bold 28px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('CERTIFICATE OF COMPLETION', this.canvasWidth / 2, 120);
    }

    drawTitle(ctx) {
        ctx.fillStyle = '#1F2937';
        ctx.font = 'bold 48px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('TryHire.AI Assessment', this.canvasWidth / 2, 200);
    }

    drawUserName(ctx, userName) {
        ctx.fillStyle = '#374151';
        ctx.font = '24px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('This is to certify that', this.canvasWidth / 2, 280);
        
        // Draw name with gradient
        ctx.font = 'bold 56px Inter, sans-serif';
        const gradient = ctx.createLinearGradient(
            this.canvasWidth / 2 - 200, 0,
            this.canvasWidth / 2 + 200, 0
        );
        gradient.addColorStop(0, '#0065FF');
        gradient.addColorStop(1, '#0052CC');
        ctx.fillStyle = gradient;
        ctx.fillText(userName, this.canvasWidth / 2, 350);
        
        // Underline
        ctx.strokeStyle = '#0065FF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(this.canvasWidth / 2 - 250, 365);
        ctx.lineTo(this.canvasWidth / 2 + 250, 365);
        ctx.stroke();
    }

    drawCompletionText(ctx, date) {
        ctx.fillStyle = '#374151';
        ctx.font = '22px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('has successfully completed all five stages of the', this.canvasWidth / 2, 420);
        ctx.fillText('Professional Assessment Program', this.canvasWidth / 2, 455);
        ctx.fillText(`on ${new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`, this.canvasWidth / 2, 500);
    }

    drawScores(ctx, scores) {
        ctx.fillStyle = '#6B7280';
        ctx.font = 'bold 18px Inter, sans-serif';
        ctx.textAlign = 'left';
        
        const startY = 570;
        const lineHeight = 35;
        
        const stages = [
            { name: 'Resume Analysis', score: scores.resume || 'Passed' },
            { name: 'MCQ Test', score: scores.quiz || 'N/A' },
            { name: 'Essay Writing', score: scores.essay || 'Passed' },
            { name: 'Psychology Assessment', score: scores.psychology || 'Passed' },
            { name: 'AI Interview', score: scores.chat || 'Passed' }
        ];

        stages.forEach((stage, index) => {
            const y = startY + (index * lineHeight);
            ctx.fillText(`✓ ${stage.name}:`, 200, y);
            ctx.fillStyle = '#0065FF';
            ctx.font = 'bold 18px Inter, sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText(stage.score, this.canvasWidth - 200, y);
            ctx.textAlign = 'left';
            ctx.fillStyle = '#6B7280';
        });
    }

    drawSignature(ctx) {
        ctx.fillStyle = '#1F2937';
        ctx.font = 'italic 20px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('TryHire.AI Platform', this.canvasWidth / 2, this.canvasHeight - 100);
        
        // Line above signature
        ctx.strokeStyle = '#6B7280';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(this.canvasWidth / 2 - 100, this.canvasHeight - 110);
        ctx.lineTo(this.canvasWidth / 2 + 100, this.canvasHeight - 110);
        ctx.stroke();
    }

    drawLogo(ctx) {
        // Draw simple logo/badge
        ctx.fillStyle = '#0065FF';
        ctx.font = 'bold 16px Inter, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('Verified Completion', this.canvasWidth - 80, this.canvasHeight - 80);
    }

    download(dataUrl, fileName = 'TryHier-Certificate.png') {
        const link = document.createElement('a');
        link.download = fileName;
        link.href = dataUrl;
        link.click();
    }

    async createAndDownload(userName, userEmail) {
        const completionDate = Date.now();
        const scores = {
            resume: 'Passed',
            quiz: localStorage.getItem('quizScore') || '7/10',
            essay: 'Passed',
            psychology: 'Passed',
            chat: 'Passed'
        };

        const imageData = await this.generate(userName, userEmail, completionDate, scores);
        this.download(imageData, `TryHier-Certificate-${userName.replace(/\s+/g, '-')}.png`);
    }
}

// Make globally available
window.CertificateGenerator = CertificateGenerator;

