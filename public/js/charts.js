// Simple Chart Library for Results Visualization

class SimpleChart {
    constructor(canvasId, type = 'bar') {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) {
            console.error(`Canvas #${canvasId} not found`);
            return;
        }
        this.ctx = this.canvas.getContext('2d');
        this.type = type;
        this.data = null;
    }

    renderBarChart(data, options = {}) {
        const { width = 600, height = 400, padding = 60 } = options;
        this.canvas.width = width;
        this.canvas.height = height;

        const ctx = this.ctx;
        ctx.clearRect(0, 0, width, height);

        // Calculate dimensions
        const chartWidth = width - padding * 2;
        const chartHeight = height - padding * 2;
        const barWidth = chartWidth / data.labels.length - 20;
        const maxValue = Math.max(...data.values);

        // Draw bars
        data.values.forEach((value, index) => {
            const barHeight = (value / maxValue) * chartHeight;
            const x = padding + index * (chartWidth / data.labels.length) + 10;
            const y = height - padding - barHeight;

            // Draw bar with gradient
            const gradient = ctx.createLinearGradient(0, y, 0, height - padding);
            gradient.addColorStop(0, data.colors[index] || '#0065FF');
            gradient.addColorStop(1, this.adjustColor(data.colors[index] || '#0065FF', -20));
            
            ctx.fillStyle = gradient;
            ctx.fillRect(x, y, barWidth, barHeight);

            // Draw value on top
            ctx.fillStyle = '#1F2937';
            ctx.font = 'bold 14px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(value, x + barWidth / 2, y - 10);

            // Draw label
            ctx.fillStyle = '#6B7280';
            ctx.font = '12px Inter, sans-serif';
            ctx.fillText(data.labels[index], x + barWidth / 2, height - padding + 20);
        });
    }

    renderRadarChart(data, options = {}) {
        const { width = 400, height = 400 } = options;
        this.canvas.width = width;
        this.canvas.height = height;

        const ctx = this.ctx;
        const centerX = width / 2;
        const centerY = height / 2;
        const radius = Math.min(width, height) / 2 - 60;
        const angleStep = (Math.PI * 2) / data.labels.length;

        ctx.clearRect(0, 0, width, height);

        // Draw background grid
        ctx.strokeStyle = '#E5E7EB';
        ctx.lineWidth = 1;
        for (let i = 1; i <= 5; i++) {
            const r = (radius / 5) * i;
            ctx.beginPath();
            for (let j = 0; j <= data.labels.length; j++) {
                const angle = angleStep * j - Math.PI / 2;
                const x = centerX + r * Math.cos(angle);
                const y = centerY + r * Math.sin(angle);
                if (j === 0) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            }
            ctx.closePath();
            ctx.stroke();
        }

        // Draw axes
        ctx.strokeStyle = '#D1D5DB';
        data.labels.forEach((_, index) => {
            const angle = angleStep * index - Math.PI / 2;
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.lineTo(
                centerX + radius * Math.cos(angle),
                centerY + radius * Math.sin(angle)
            );
            ctx.stroke();
        });

        // Draw data
        ctx.beginPath();
        ctx.strokeStyle = '#0065FF';
        ctx.fillStyle = 'rgba(0, 101, 255, 0.2)';
        ctx.lineWidth = 2;

        data.values.forEach((value, index) => {
            const angle = angleStep * index - Math.PI / 2;
            const r = (value / 100) * radius;
            const x = centerX + r * Math.cos(angle);
            const y = centerY + r * Math.sin(angle);

            if (index === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }

            // Draw point
            ctx.fillStyle = '#0065FF';
            ctx.beginPath();
            ctx.arc(x, y, 4, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.closePath();
        ctx.stroke();
        ctx.fill();

        // Draw labels
        ctx.fillStyle = '#1F2937';
        ctx.font = 'bold 12px Inter, sans-serif';
        ctx.textAlign = 'center';
        data.labels.forEach((label, index) => {
            const angle = angleStep * index - Math.PI / 2;
            const labelRadius = radius + 30;
            const x = centerX + labelRadius * Math.cos(angle);
            const y = centerY + labelRadius * Math.sin(angle);
            ctx.fillText(label, x, y);
        });
    }

    adjustColor(color, amount) {
        return '#' + color.replace(/^#/, '').replace(/../g, color =>
            ('0' + Math.min(255, Math.max(0, parseInt(color, 16) + amount)).toString(16)).substr(-2)
        );
    }
}

// Make globally available
window.SimpleChart = SimpleChart;

