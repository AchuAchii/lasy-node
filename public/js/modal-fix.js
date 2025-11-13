// Modal Fix - Simplified version
document.addEventListener('DOMContentLoaded', function() {
    console.log('Modal fix script loaded (simplified)');
    
    // Just ensure modal content is interactive - nothing fancy
    function enableModalWhenOpen() {
        const modal = document.getElementById('login-modal');
        if (modal && modal.classList.contains('visible')) {
            const modalContent = modal.querySelector('.modal-content');
            if (modalContent) {
                // Simply ensure inputs are enabled
                const inputs = modalContent.querySelectorAll('input, textarea, select');
                inputs.forEach(function(input) {
                    input.disabled = false;
                    input.readonly = false;
                    input.style.pointerEvents = 'auto';
                });
                
                // Ensure buttons are enabled
                const buttons = modalContent.querySelectorAll('button');
                buttons.forEach(function(btn) {
                    btn.disabled = false;
                    btn.style.pointerEvents = 'auto';
                });
                
                // Ensure tabs are enabled
                const tabs = modalContent.querySelectorAll('.modal-tab');
                tabs.forEach(function(tab) {
                    tab.style.pointerEvents = 'auto';
                    tab.disabled = false;
                });
            }
        }
    }
    
    // Watch for modal opening
    const modal = document.getElementById('login-modal');
    if (modal) {
        const observer = new MutationObserver(function(mutations) {
            mutations.forEach(function(mutation) {
                if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                    if (modal.classList.contains('visible')) {
                        setTimeout(enableModalWhenOpen, 100);
                    }
                }
            });
        });
        observer.observe(modal, { attributes: true, attributeFilter: ['class'] });
    }
});
