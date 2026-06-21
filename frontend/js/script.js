// ============================================
// Freeze Reason Configuration
// ============================================
const FREEZE_REASONS = {
    consecutive_failures: {
        type: 'consecutive_failures',
        title: '账号已被临时冻结',
        reason: '连续密码错误次数过多',
        detail: '系统检测到您的账号在短时间内连续输入错误密码超过5次。为保护您的账号安全，防止暴力破解攻击，已暂时冻结该账号的登录权限。',
        unfreeze: '<strong>方式一（推荐）：</strong>点击下方"立即解冻"按钮，通过手机验证码快速解冻；<br><strong>方式二：</strong>等待冻结时间结束后自动解冻；<br><strong>方式三：</strong>通过"忘记密码"重置密码后立即解锁。',
        durationMinutes: 30,
        showCountdown: true,
        themeClass: ''
    },
    location_risk: {
        type: 'location_risk',
        title: '账号存在异地登录风险',
        reason: '检测到非常用地点登录',
        detail: '系统检测到本次登录地点与您的常用登录地存在较大差异（上次登录：北京市，本次登录：广东省深圳市）。为保障账号安全，系统已临时限制登录，需要您验证身份后才能继续使用。',
        unfreeze: '<strong>方式一（推荐）：</strong>点击下方"立即解冻"按钮，通过绑定手机短信验证码验证身份；<br><strong>方式二：</strong>使用网易邮箱App扫码验证后解锁；<br><strong>方式三：</strong>联系人工客服审核解冻。',
        durationMinutes: 0,
        showCountdown: false,
        themeClass: 'location'
    },
    complaint_protection: {
        type: 'complaint_protection',
        title: '账号因投诉被保护性冻结',
        reason: '账号收到安全投诉',
        detail: '系统收到针对该账号的安全投诉（可能涉及发送垃圾邮件、异常行为等）。为防止账号被盗用后对您和他人造成影响，已启动保护性冻结机制，请您核实账号使用情况。',
        unfreeze: '<strong>方式一：</strong>点击下方"立即解冻"按钮，完成身份验证和安全检查后解冻；<br><strong>方式二：</strong>登录网易账号安全中心检查账号安全状态；<br><strong>方式三：</strong>联系人工客服说明情况，审核通过后解冻。',
        durationMinutes: 0,
        showCountdown: false,
        themeClass: 'complaint'
    }
};

// ============================================
// State Management
// ============================================
let loginFailCount = 0;
const MAX_LOGIN_ATTEMPTS = 5;
let currentFreezeType = null;
let freezeStartTime = null;
let countdownTimer = null;

// ============================================
// Original Toggle Functions
// ============================================
function togglePassword() {
    const passwordInput = document.getElementById('password');
    const eyeIconSvg = document.getElementById('eyeIconSvg');
    
    const isPassword = passwordInput.getAttribute('type') === 'password';
    const type = isPassword ? 'text' : 'password';
    passwordInput.setAttribute('type', type);
    
    if (isPassword) {
        eyeIconSvg.innerHTML = '<path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>';
    } else {
        eyeIconSvg.innerHTML = '<path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46A11.804 11.804 0 0 0 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/>';
    }
}

function toggleLoginMode() {
    const passwordView = document.getElementById('password-login-view');
    const qrView = document.getElementById('qr-login-view');
    const frozenView = document.getElementById('frozen-view');
    const qrToggleIcon = document.getElementById('qrToggleIcon');
    const qrTooltip = document.getElementById('qrTooltip');

    const isPasswordMode = passwordView.style.display !== 'none';
    const isFrozenMode = frozenView.style.display !== 'none';

    if (isFrozenMode) {
        return;
    }

    if (isPasswordMode) {
        passwordView.style.display = 'none';
        qrView.style.display = 'block';
        
        qrToggleIcon.innerHTML = `
            <svg viewBox="0 0 24 24" class="pc-icon-svg" fill="#999">
                <path d="M20 3H4c-1.1 0-2 .9-2 2v11c0 1.1.9 2 2 2h3l-1 1v2h12v-2l-1-1h3c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 13H4V5h16v11z"/>
            </svg>
        `;
        
        qrTooltip.innerHTML = `
            账号密码登录
            <div class="tooltip-arrow"></div>
        `;
    } else {
        passwordView.style.display = 'block';
        qrView.style.display = 'none';
        
        qrToggleIcon.innerHTML = '<img src="images/qr_icon.png" alt="切换登录模式" class="corner-img">';
        
        qrTooltip.innerHTML = `
            扫码登录
            <div class="tooltip-arrow"></div>
        `;
    }
}

// ============================================
// Toast Functionality
// ============================================
function showToast(message, type = 'info') {
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let icon = '';
    if (type === 'success') icon = '✓';
    else if (type === 'error') icon = '✕';
    else icon = 'ℹ';

    toast.innerHTML = `<span class="toast-icon">${icon}</span>${message}`;
    
    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('show');
    }, 10);

    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            container.removeChild(toast);
        }, 300);
    }, 3000);
}

// ============================================
// Account Freeze Functions
// ============================================

function showFrozenView(freezeType) {
    const config = FREEZE_REASONS[freezeType];
    if (!config) return;

    currentFreezeType = freezeType;
    freezeStartTime = Date.now();

    const passwordView = document.getElementById('password-login-view');
    const qrView = document.getElementById('qr-login-view');
    const frozenView = document.getElementById('frozen-view');

    passwordView.style.display = 'none';
    qrView.style.display = 'none';
    frozenView.style.display = 'block';

    const frozenIcon = document.getElementById('frozenIcon');
    const frozenTitle = document.getElementById('frozenTitle');
    const frozenReason = document.getElementById('frozenReason');
    const frozenDetail = document.getElementById('frozenDetail');
    const frozenUnfreeze = document.getElementById('frozenUnfreeze');
    const frozenTimeBox = document.getElementById('frozenTimeBox');
    const frozenReasonBox = document.querySelector('.frozen-reason-box');

    frozenIcon.className = 'frozen-icon' + (config.themeClass ? ' ' + config.themeClass : '');
    frozenTitle.className = 'frozen-title' + (config.themeClass ? ' ' + config.themeClass : '');
    frozenReasonBox.className = 'frozen-reason-box' + (config.themeClass ? ' ' + config.themeClass : '');
    frozenReason.className = 'frozen-reason-text' + (config.themeClass ? ' ' + config.themeClass : '');

    frozenTitle.textContent = config.title;
    frozenReason.textContent = config.reason;
    frozenDetail.textContent = config.detail;
    frozenUnfreeze.innerHTML = config.unfreeze;

    if (config.showCountdown && config.durationMinutes > 0) {
        frozenTimeBox.style.display = 'block';
        startCountdown(config.durationMinutes * 60);
    } else {
        frozenTimeBox.style.display = 'none';
        if (countdownTimer) {
            clearInterval(countdownTimer);
            countdownTimer = null;
        }
    }
}

function hideFrozenView() {
    const passwordView = document.getElementById('password-login-view');
    const qrView = document.getElementById('qr-login-view');
    const frozenView = document.getElementById('frozen-view');

    frozenView.style.display = 'none';
    passwordView.style.display = 'block';

    if (countdownTimer) {
        clearInterval(countdownTimer);
        countdownTimer = null;
    }

    currentFreezeType = null;
    freezeStartTime = null;
}

function startCountdown(totalSeconds) {
    const countdownEl = document.getElementById('frozenCountdown');
    
    const updateCountdown = () => {
        const now = Date.now();
        const endTime = freezeStartTime + (totalSeconds * 1000);
        const remainingMs = endTime - now;

        if (remainingMs <= 0) {
            countdownEl.textContent = '00分00秒';
            clearInterval(countdownTimer);
            countdownTimer = null;
            showToast('冻结时间已结束，您可以重新尝试登录', 'success');
            setTimeout(() => {
                backToLoginFlow();
            }, 1500);
            return;
        }

        const remainingSec = Math.ceil(remainingMs / 1000);
        const minutes = Math.floor(remainingSec / 60);
        const seconds = remainingSec % 60;
        countdownEl.textContent = `${String(minutes).padStart(2, '0')}分${String(seconds).padStart(2, '0')}秒`;
    };

    updateCountdown();
    countdownTimer = setInterval(updateCountdown, 1000);
}

function handleUnfreeze() {
    showToast('正在跳转到身份验证页面...', 'info');
    
    setTimeout(() => {
        const mockVerified = true;
        if (mockVerified) {
            loginFailCount = 0;
            showToast('身份验证成功，账号已解冻！', 'success');
            setTimeout(() => {
                backToLoginFlow();
            }, 1000);
        } else {
            showToast('身份验证失败，请重试或联系客服', 'error');
        }
    }, 1500);
}

function backToLoginFlow() {
    hideFrozenView();
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    if (usernameInput) usernameInput.value = '';
    if (passwordInput) passwordInput.value = '';
    showToast('请重新登录您的账号', 'info');
    setTimeout(() => {
        if (usernameInput) usernameInput.focus();
    }, 500);
}

// ============================================
// Helper: Simulate Different Freeze Scenarios
// ============================================
function getRandomFreezeType() {
    const types = Object.keys(FREEZE_REASONS);
    const weights = [0.5, 0.3, 0.2];
    const random = Math.random();
    let cumulative = 0;
    for (let i = 0; i < types.length; i++) {
        cumulative += weights[i];
        if (random < cumulative) return types[i];
    }
    return types[0];
}

// ============================================
// Validation & Login Logic
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    const loginBtn = document.getElementById('loginBtn');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const unfreezeBtn = document.getElementById('unfreezeBtn');
    const backToLoginBtn = document.getElementById('backToLoginBtn');

    if (unfreezeBtn) {
        unfreezeBtn.addEventListener('click', handleUnfreeze);
    }

    if (backToLoginBtn) {
        backToLoginBtn.addEventListener('click', backToLoginFlow);
    }

    if (loginBtn) {
        loginBtn.addEventListener('click', () => {
            const username = usernameInput.value.trim();
            const password = passwordInput.value.trim();

            if (!username) {
                showToast('请输入邮箱账号或手机号码', 'error');
                usernameInput.focus();
                return;
            }

            if (!password) {
                showToast('请输入密码', 'error');
                passwordInput.focus();
                return;
            }

            loginFailCount++;

            if (loginFailCount >= MAX_LOGIN_ATTEMPTS) {
                showToast('密码错误次数过多，账号即将被冻结...', 'error');
                setTimeout(() => {
                    const freezeType = loginFailCount >= MAX_LOGIN_ATTEMPTS + 2 
                        ? getRandomFreezeType() 
                        : 'consecutive_failures';
                    showFrozenView(freezeType);
                }, 800);
                return;
            }

            const remainingAttempts = MAX_LOGIN_ATTEMPTS - loginFailCount;
            if (remainingAttempts <= 2) {
                showToast(`密码错误，您还有 ${remainingAttempts} 次尝试机会`, 'error');
            } else {
                showToast('账号或密码错误，请重新输入', 'error');
            }

            if (loginFailCount === 3) {
                setTimeout(() => {
                    showFrozenView('location_risk');
                }, 500);
            } else if (loginFailCount === 4) {
                setTimeout(() => {
                    showFrozenView('complaint_protection');
                }, 500);
            }
        });
    }
});
