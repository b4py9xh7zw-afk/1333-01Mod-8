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
        themeClass: '',
        verificationType: 'phone',
        verificationInfo: '为了确保是本人操作，请使用绑定手机接收验证码完成身份验证。'
    },
    location_risk: {
        type: 'location_risk',
        title: '账号存在异地登录风险',
        reason: '检测到非常用地点登录',
        detail: '系统检测到本次登录地点与您的常用登录地存在较大差异（上次登录：北京市，本次登录：广东省深圳市）。为保障账号安全，系统已临时限制登录，需要您验证身份后才能继续使用。',
        unfreeze: '<strong>方式一（推荐）：</strong>点击下方"立即解冻"按钮，确认登录地点并验证身份；<br><strong>方式二：</strong>使用网易邮箱App扫码验证后解锁；<br><strong>方式三：</strong>联系人工客服审核解冻。',
        durationMinutes: 0,
        showCountdown: false,
        themeClass: 'location',
        verificationType: 'location',
        verificationInfo: '检测到非常用地点登录，请确认当前登录信息是您本人操作。'
    },
    complaint_protection: {
        type: 'complaint_protection',
        title: '账号因投诉被保护性冻结',
        reason: '账号收到安全投诉',
        detail: '系统收到针对该账号的安全投诉（可能涉及发送垃圾邮件、异常行为等）。为防止账号被盗用后对您和他人造成影响，已启动保护性冻结机制，请您核实账号使用情况。',
        unfreeze: '<strong>方式一：</strong>点击下方"立即解冻"按钮，完成安全检查后解冻；<br><strong>方式二：</strong>登录网易账号安全中心检查账号安全状态；<br><strong>方式三：</strong>联系人工客服说明情况，审核通过后解冻。',
        durationMinutes: 0,
        showCountdown: false,
        themeClass: 'complaint',
        verificationType: 'security',
        verificationInfo: '账号因安全投诉被保护性冻结，请完成安全检查以确认账号使用情况。'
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
let codeCountdownTimer = null;
let currentCode = null;
let codeSent = false;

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

// ============================================
// Unfreeze Modal Functions
// ============================================

function openUnfreezeModal() {
    const config = FREEZE_REASONS[currentFreezeType];
    if (!config) return;

    const modal = document.getElementById('unfreezeModal');
    const modalTitle = document.getElementById('modalTitle');
    const verificationInfo = document.getElementById('verificationInfo');
    const phoneStep = document.getElementById('phoneStep');
    const locationStep = document.getElementById('locationStep');
    const securityStep = document.getElementById('securityStep');
    const verificationLoading = document.getElementById('verificationLoading');
    const confirmBtn = document.getElementById('modalConfirmBtn');
    const codeInput = document.getElementById('verifyCode');
    const codeError = document.getElementById('codeError');
    const locationConfirm = document.getElementById('locationConfirm');
    const currentLocation = document.getElementById('currentLocation');
    const loginTime = document.getElementById('loginTime');

    const now = new Date();
    const timeStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    loginTime.textContent = timeStr;

    const locations = ['广东省深圳市', '上海市浦东新区', '浙江省杭州市', '江苏省南京市'];
    currentLocation.textContent = locations[Math.floor(Math.random() * locations.length)];

    modalTitle.textContent = config.title.includes('异地') ? '异地登录确认' : 
                            config.title.includes('投诉') ? '安全检查' : '身份验证';
    verificationInfo.textContent = config.verificationInfo;

    phoneStep.style.display = 'none';
    locationStep.style.display = 'none';
    securityStep.style.display = 'none';
    verificationLoading.style.display = 'none';
    codeError.style.display = 'none';
    confirmBtn.disabled = true;
    codeInput.value = '';
    codeSent = false;
    currentCode = null;
    if (codeCountdownTimer) {
        clearInterval(codeCountdownTimer);
        codeCountdownTimer = null;
    }
    const sendCodeBtn = document.getElementById('sendCodeBtn');
    sendCodeBtn.disabled = false;
    sendCodeBtn.textContent = '获取验证码';
    
    const q1Radios = document.querySelectorAll('input[name="q1"]');
    const q2Radios = document.querySelectorAll('input[name="q2"]');
    q1Radios.forEach(r => r.checked = false);
    q2Radios.forEach(r => r.checked = false);
    locationConfirm.checked = false;

    switch (config.verificationType) {
        case 'phone':
            phoneStep.style.display = 'block';
            break;
        case 'location':
            locationStep.style.display = 'block';
            break;
        case 'security':
            securityStep.style.display = 'block';
            break;
    }

    modal.style.display = 'flex';
}

function closeUnfreezeModal() {
    const modal = document.getElementById('unfreezeModal');
    modal.style.display = 'none';
    
    if (codeCountdownTimer) {
        clearInterval(codeCountdownTimer);
        codeCountdownTimer = null;
    }
}

function sendVerificationCode() {
    if (codeSent) return;

    const sendBtn = document.getElementById('sendCodeBtn');
    currentCode = Math.floor(100000 + Math.random() * 900000).toString();
    
    showToast(`验证码已发送：${currentCode}`, 'info');
    codeSent = true;
    sendBtn.disabled = true;

    let countdown = 60;
    sendBtn.textContent = `${countdown}秒后重新获取`;
    
    codeCountdownTimer = setInterval(() => {
        countdown--;
        if (countdown <= 0) {
            clearInterval(codeCountdownTimer);
            codeCountdownTimer = null;
            codeSent = false;
            sendBtn.disabled = false;
            sendBtn.textContent = '获取验证码';
        } else {
            sendBtn.textContent = `${countdown}秒后重新获取`;
        }
    }, 1000);
}

function verifyAndUnfreeze() {
    const config = FREEZE_REASONS[currentFreezeType];
    if (!config) return;

    const phoneStep = document.getElementById('phoneStep');
    const locationStep = document.getElementById('locationStep');
    const securityStep = document.getElementById('securityStep');
    const verificationLoading = document.getElementById('verificationLoading');
    const confirmBtn = document.getElementById('modalConfirmBtn');
    const cancelBtn = document.getElementById('modalCancelBtn');
    const closeBtn = document.getElementById('modalCloseBtn');

    if (config.verificationType === 'phone') {
        const codeInput = document.getElementById('verifyCode');
        const codeError = document.getElementById('codeError');
        const enteredCode = codeInput.value.trim();

        if (!enteredCode) {
            codeError.style.display = 'block';
            codeError.textContent = '请输入验证码';
            return;
        }

        if (!codeSent || !currentCode) {
            codeError.style.display = 'block';
            codeError.textContent = '请先获取验证码';
            return;
        }

        if (enteredCode !== currentCode) {
            codeError.style.display = 'block';
            codeError.textContent = '验证码错误，请重新输入';
            return;
        }

        codeError.style.display = 'none';
    } else if (config.verificationType === 'location') {
        const locationConfirm = document.getElementById('locationConfirm');
        if (!locationConfirm.checked) {
            showToast('请勾选确认是本人操作', 'error');
            return;
        }
    } else if (config.verificationType === 'security') {
        const q1Checked = document.querySelector('input[name="q1"]:checked');
        const q2Checked = document.querySelector('input[name="q2"]:checked');
        
        if (!q1Checked || !q2Checked) {
            showToast('请完成所有安全问题', 'error');
            return;
        }

        if (q1Checked.value === 'yes') {
            showToast('检测到您认为账号可能被盗用，请立即联系客服处理', 'warning');
            return;
        }
    }

    phoneStep.style.display = 'none';
    locationStep.style.display = 'none';
    securityStep.style.display = 'none';
    verificationLoading.style.display = 'flex';
    confirmBtn.disabled = true;
    cancelBtn.disabled = true;
    closeBtn.disabled = true;

    setTimeout(() => {
        loginFailCount = 0;
        showToast('身份验证成功，账号已解冻！', 'success');
        closeUnfreezeModal();
        setTimeout(() => {
            backToLoginFlow();
        }, 500);
    }, 2000);
}

function handleUnfreeze() {
    openUnfreezeModal();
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
// Validation & Login Logic
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    const loginBtn = document.getElementById('loginBtn');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const unfreezeBtn = document.getElementById('unfreezeBtn');
    const backToLoginBtn = document.getElementById('backToLoginBtn');
    const modalCloseBtn = document.getElementById('modalCloseBtn');
    const modalCancelBtn = document.getElementById('modalCancelBtn');
    const modalConfirmBtn = document.getElementById('modalConfirmBtn');
    const sendCodeBtn = document.getElementById('sendCodeBtn');
    const verifyCodeInput = document.getElementById('verifyCode');
    const locationConfirm = document.getElementById('locationConfirm');

    if (unfreezeBtn) {
        unfreezeBtn.addEventListener('click', handleUnfreeze);
    }

    if (backToLoginBtn) {
        backToLoginBtn.addEventListener('click', backToLoginFlow);
    }

    if (modalCloseBtn) {
        modalCloseBtn.addEventListener('click', closeUnfreezeModal);
    }

    if (modalCancelBtn) {
        modalCancelBtn.addEventListener('click', closeUnfreezeModal);
    }

    if (modalConfirmBtn) {
        modalConfirmBtn.addEventListener('click', verifyAndUnfreeze);
    }

    if (sendCodeBtn) {
        sendCodeBtn.addEventListener('click', sendVerificationCode);
    }

    if (verifyCodeInput) {
        verifyCodeInput.addEventListener('input', () => {
            const codeError = document.getElementById('codeError');
            const confirmBtn = document.getElementById('modalConfirmBtn');
            const value = verifyCodeInput.value.trim();
            codeError.style.display = 'none';
            confirmBtn.disabled = value.length !== 6;
        });
    }

    if (locationConfirm) {
        locationConfirm.addEventListener('change', () => {
            const confirmBtn = document.getElementById('modalConfirmBtn');
            confirmBtn.disabled = !locationConfirm.checked;
        });
    }

    const q1Radios = document.querySelectorAll('input[name="q1"]');
    const q2Radios = document.querySelectorAll('input[name="q2"]');
    
    const checkSecurityQuestions = () => {
        const confirmBtn = document.getElementById('modalConfirmBtn');
        const q1Checked = document.querySelector('input[name="q1"]:checked');
        const q2Checked = document.querySelector('input[name="q2"]:checked');
        confirmBtn.disabled = !q1Checked || !q2Checked;
    };

    q1Radios.forEach(radio => radio.addEventListener('change', checkSecurityQuestions));
    q2Radios.forEach(radio => radio.addEventListener('change', checkSecurityQuestions));

    document.getElementById('unfreezeModal').addEventListener('click', (e) => {
        if (e.target.id === 'unfreezeModal') {
            closeUnfreezeModal();
        }
    });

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
                    showFrozenView('consecutive_failures');
                }, 800);
                return;
            }

            const remainingAttempts = MAX_LOGIN_ATTEMPTS - loginFailCount;
            if (remainingAttempts <= 2) {
                showToast(`密码错误，您还有 ${remainingAttempts} 次尝试机会`, 'error');
            } else {
                showToast('账号或密码错误，请重新输入', 'error');
            }
        });
    }
});
