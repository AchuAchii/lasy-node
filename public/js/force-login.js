// Force Login Button to Work - Ultimate Solution
(function() {
    'use strict';
    
    console.log('Force login script loaded');
    
    // Function to update UI after login
    function updateUIAfterLogin(user) {
        // Set logged in state
        if (typeof window.isLoggedIn !== 'undefined') {
            window.isLoggedIn = true;
        }
        
        // Store user data
        const email = user.email || '';
        const firstName = user.firstName || email.split('@')[0];
        const lastName = user.lastName || '';
        const fullName = `${firstName} ${lastName}`.trim() || 'User';
        
        localStorage.setItem('currentUserEmail', email);
        localStorage.setItem('currentUserName', fullName);
        localStorage.setItem('currentUser', JSON.stringify(user));
        
        // Update UI elements
        const loginBtn = document.getElementById('login-btn');
        const userMenu = document.getElementById('user-menu');
        const logoutBtn = document.getElementById('logout-btn');
        const dropdownEmail = document.getElementById('dropdown-useremail');
        const dropdownName = document.getElementById('dropdown-username');
        
        if (loginBtn) loginBtn.classList.add('hidden');
        if (userMenu) userMenu.classList.remove('hidden');
        if (logoutBtn) logoutBtn.classList.add('hidden');
        if (dropdownEmail) dropdownEmail.textContent = email;
        if (dropdownName) dropdownName.textContent = fullName;
        
        console.log('UI updated after login');
    }
    
    function setupLoginButton() {
        const signInBtn = document.getElementById('btn-sign-in-submit');
        
        if (signInBtn) {
            console.log('Found Sign In button, setting up handlers');
            
            // Remove ALL existing event listeners by cloning
            const newBtn = signInBtn.cloneNode(true);
            signInBtn.parentNode.replaceChild(newBtn, signInBtn);
            
            // Force styles
            newBtn.style.pointerEvents = 'auto';
            newBtn.style.cursor = 'pointer';
            newBtn.style.zIndex = '99999';
            newBtn.style.position = 'relative';
            
            // Multiple event handlers
            newBtn.onclick = function(e) {
                console.log('onclick handler triggered');
                e.preventDefault();
                e.stopPropagation();
                
                const email = document.getElementById('login-email');
                const password = document.getElementById('login-password');
                
                if (!email || !password) {
                    console.error('Email or password inputs not found');
                    return false;
                }
                
                const emailVal = email.value.trim();
                const passwordVal = password.value.trim();
                
                console.log('Email:', emailVal, 'Password length:', passwordVal.length);
                
                if (!emailVal || !passwordVal) {
                    alert('Please enter both email and password');
                    return false;
                }
                
                // Login logic
                const user = {
                    email: emailVal,
                    firstName: emailVal.split('@')[0],
                    lastName: ''
                };
                
                localStorage.setItem('currentUser', JSON.stringify(user));
                
                // Update UI
                updateUIAfterLogin(user);
                
                // Hide modal
                const modal = document.getElementById('login-modal');
                if (modal) {
                    modal.classList.remove('visible');
                }
                document.body.style.overflow = '';
                
                return false;
            };
            
            // AddEventListener as backup
            newBtn.addEventListener('click', function(e) {
                console.log('addEventListener handler triggered');
                e.preventDefault();
                e.stopPropagation();
                
                const email = document.getElementById('login-email');
                const password = document.getElementById('login-password');
                
                if (!email || !password) return false;
                
                const emailVal = email.value.trim();
                const passwordVal = password.value.trim();
                
                if (!emailVal || !passwordVal) {
                    alert('Please enter both email and password');
                    return false;
                }
                
                const user = {
                    email: emailVal,
                    firstName: emailVal.split('@')[0],
                    lastName: ''
                };
                
                localStorage.setItem('currentUser', JSON.stringify(user));
                
                updateUIAfterLogin(user);
                
                const modal = document.getElementById('login-modal');
                if (modal) {
                    modal.classList.remove('visible');
                }
                document.body.style.overflow = '';
                
                return false;
            }, true);
            
            // mousedown as another backup
            newBtn.addEventListener('mousedown', function(e) {
                console.log('mousedown handler triggered');
                e.preventDefault();
                return false;
            });
            
            console.log('Sign In button handlers set up successfully');
        } else {
            console.log('Sign In button NOT found yet');
        }
    }
    
    // Try immediately
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
            setTimeout(setupLoginButton, 100);
            setTimeout(setupLoginButton, 500);
            setTimeout(setupLoginButton, 1000);
        });
    } else {
        setTimeout(setupLoginButton, 100);
        setTimeout(setupLoginButton, 500);
        setTimeout(setupLoginButton, 1000);
    }
    
    // Watch for modal opening
    const modal = document.getElementById('login-modal');
    if (modal) {
        const observer = new MutationObserver(function(mutations) {
            mutations.forEach(function(mutation) {
                if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                    if (modal.classList.contains('visible')) {
                        console.log('Modal opened, setting up button');
                        setTimeout(setupLoginButton, 50);
                        setTimeout(setupLoginButton, 200);
                        setTimeout(setupLoginButton, 500);
                    }
                }
            });
        });
        observer.observe(modal, { attributes: true, attributeFilter: ['class'] });
    }
    
    // Global click handler as ultimate backup
    document.addEventListener('click', function(e) {
        const target = e.target;
        if (target && (target.id === 'btn-sign-in-submit' || (target.classList.contains('btn-primary') && target.closest('#login-section')))) {
            console.log('Global click handler: Sign In button clicked');
            e.preventDefault();
            e.stopPropagation();
            
            const email = document.getElementById('login-email');
            const password = document.getElementById('login-password');
            
            if (!email || !password) {
                console.error('Inputs not found');
                return false;
            }
            
            const emailVal = email.value.trim();
            const passwordVal = password.value.trim();
            
            if (!emailVal || !passwordVal) {
                alert('Please enter both email and password');
                return false;
            }
            
            const user = {
                email: emailVal,
                firstName: emailVal.split('@')[0],
                lastName: ''
            };
            
            localStorage.setItem('currentUser', JSON.stringify(user));
            
            if (typeof updateUIForLoggedInUser === 'function') {
                updateUIForLoggedInUser(user);
            }
            
            const modal = document.getElementById('login-modal');
            if (modal) {
                modal.classList.remove('visible');
            }
            document.body.style.overflow = '';
            
            return false;
        }
    }, true);
})();

