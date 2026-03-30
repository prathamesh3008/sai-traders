
const currencyFormatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
});

const WEIGHT_OPTIONS = [
    { id: '250g', label: '250 gm', multiplier: 0.25 },
    { id: '500g', label: '500 gm', multiplier: 0.5 },
    { id: '750g', label: '750 gm', multiplier: 0.75 },
    { id: '1kg', label: '1 kg', multiplier: 1 },
    { id: '1_5kg', label: '1.5 kg', multiplier: 1.5 },
    { id: '2kg', label: '2 kg', multiplier: 2 },
    { id: 'bulk', label: 'Bulk Order (> 2 kg)', multiplier: null, isBulk: true }
];

const THEME_OPTIONS = [
    { id: 'green', label: 'Green Theme' },
    { id: 'blue', label: 'Blue Theme' },
    { id: 'earth', label: 'Earth Theme' },
    { id: 'teal', label: 'Teal Theme' },
    { id: 'mint', label: 'Mint Theme' },
    { id: 'ocean', label: 'Ocean Theme' },
    { id: 'violet', label: 'Violet Theme' },
    { id: 'rose', label: 'Rose Theme' },
    { id: 'sunset', label: 'Sunset Theme' },
    { id: 'berry', label: 'Berry Theme' },
    { id: 'slate', label: 'Slate Theme' },
    { id: 'terracotta', label: 'Terracotta Theme' },
    { id: 'forest', label: 'Forest Theme' },
    { id: 'charcoal', label: 'Charcoal Theme' }
];

const appState = {
    store: {
        allProducts: [],
        filteredProducts: [],
        cart: normalizeCartItems(JSON.parse(localStorage.getItem('sai_traders_cart') || '[]')),
        currentCategory: 'all',
        checkoutItems: null
    },
    admin: {
        products: [],
        orders: [],
        productPage: 1,
        orderPage: 1,
        productPageSize: 6,
        orderPageSize: 6,
        productQuery: '',
        orderQuery: '',
        orderStatus: 'all',
        currentSection: 'overview',
        confirmResolver: null,
        salesChart: null,
        productsChart: null
    }
};

const FALLBACK_IMAGE = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
  <defs>
    <linearGradient id="g" x1="0" x2="1" y1="0" y2="1">
      <stop stop-color="#f8fafc"/>
      <stop offset="1" stop-color="#e2e8f0"/>
    </linearGradient>
  </defs>
  <rect width="400" height="400" rx="32" fill="url(#g)"/>
  <circle cx="200" cy="156" r="52" fill="#2f855a" opacity="0.18"/>
  <text x="200" y="232" text-anchor="middle" font-family="Inter, Arial" font-size="26" fill="#335a4a">Sai Traders</text>
  <text x="200" y="264" text-anchor="middle" font-family="Inter, Arial" font-size="16" fill="#5b7267">Image unavailable</text>
</svg>
`)}`;

function formatCurrency(value) {
    return currencyFormatter.format(Number(value) || 0);
}

function getThemeColor(variableName, fallback) {
    const value = getComputedStyle(document.documentElement).getPropertyValue(variableName).trim();
    return value || fallback;
}

function applyTheme(themeId = 'green') {
    const root = document.documentElement;
    const activeTheme = THEME_OPTIONS.find(theme => theme.id === themeId)?.id || 'green';

    if (activeTheme === 'green') {
        root.removeAttribute('data-theme');
    } else {
        root.setAttribute('data-theme', activeTheme);
    }

    localStorage.setItem('sai_traders_theme', activeTheme);
    updateThemeToggleLabel(activeTheme);
}

function getSavedTheme() {
    return localStorage.getItem('sai_traders_theme') || 'green';
}

function updateThemeToggleLabel(themeId) {
    const label = document.getElementById('theme-toggle-label');
    const theme = THEME_OPTIONS.find(option => option.id === themeId) || THEME_OPTIONS[0];
    if (label) {
        label.textContent = theme.label;
    }

    const toggle = document.getElementById('theme-toggle');
    if (toggle) {
        toggle.setAttribute('title', `Current: ${theme.label}. Click to change website colors.`);
    }
}

function cycleTheme() {
    const currentTheme = getSavedTheme();
    const currentIndex = THEME_OPTIONS.findIndex(theme => theme.id === currentTheme);
    const nextTheme = THEME_OPTIONS[(currentIndex + 1) % THEME_OPTIONS.length];
    applyTheme(nextTheme.id);
    showToast(`${nextTheme.label} applied.`, 'success');
}

function getWeightOptionById(weightId = '1kg') {
    return WEIGHT_OPTIONS.find(option => option.id === weightId) || WEIGHT_OPTIONS.find(option => option.id === '1kg');
}

function formatWeight(weightKg) {
    const value = Number(weightKg) || 0;
    if (value > 0 && value < 1) {
        return `${Math.round(value * 1000)} gm`;
    }

    return Number.isInteger(value) ? `${value} kg` : `${value.toFixed(2).replace(/\.00$/, '').replace(/0$/, '')} kg`;
}

function getPackPrice(productPrice, weightId) {
    const option = getWeightOptionById(weightId);
    return option?.isBulk ? Number(productPrice) : Number(productPrice) * Number(option.multiplier || 1);
}

function makeCartItemKey(productId, weightId) {
    return `${Number(productId)}-${weightId}`;
}

function normalizeCartItems(cartItems) {
    return (Array.isArray(cartItems) ? cartItems : []).map(item => {
        const option = getWeightOptionById(item.weightId || '1kg');
        const unitPrice = item.unitPrice != null ? Number(item.unitPrice) : getPackPrice(item.price, option.id);
        return {
            ...item,
            cartKey: item.cartKey || makeCartItemKey(item.id, option.id),
            quantity: Math.max(1, Number(item.quantity) || 1),
            weightId: option.id,
            weightLabel: item.weightLabel || option.label,
            weightKg: Number(item.weightKg ?? option.multiplier ?? 1),
            unitPrice
        };
    });
}

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function iconRefresh() {
    if (window.lucide) {
        window.lucide.createIcons();
    }
}

function debounce(fn, delay = 250) {
    let timer;
    return (...args) => {
        window.clearTimeout(timer);
        timer = window.setTimeout(() => fn(...args), delay);
    };
}

function setLoadingButton(button, loading, loadingLabel = 'Working...') {
    if (!button) return;

    if (loading) {
        button.dataset.originalHtml = button.innerHTML;
        button.disabled = true;
        button.innerHTML = `<span class="loading-inline" style="width:18px;height:18px;border-radius:999px;"></span><span>${loadingLabel}</span>`;
        return;
    }

    if (button.dataset.originalHtml) {
        button.innerHTML = button.dataset.originalHtml;
        delete button.dataset.originalHtml;
    }
    button.disabled = false;
    iconRefresh();
}

function showToast(message, type = 'info') {
    const stack = document.getElementById('toast-stack');
    if (!stack) return;

    const iconName = type === 'success' ? 'badge-check' : type === 'error' ? 'circle-alert' : 'info';
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <i data-lucide="${iconName}"></i>
        <div>
            <strong>${type === 'success' ? 'Success' : type === 'error' ? 'Something went wrong' : 'Heads up'}</strong>
            <div>${escapeHtml(message)}</div>
        </div>
    `;

    stack.appendChild(toast);
    iconRefresh();

    window.setTimeout(() => {
        toast.remove();
    }, 3200);
}

function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');

    if (!document.querySelector('.modal.is-open')) {
        document.body.classList.remove('modal-open');
    }
}

function bindModalControls() {
    document.querySelectorAll('[data-close-modal]').forEach(button => {
        button.addEventListener('click', () => closeModal(button.dataset.closeModal));
    });

    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', event => {
            if (event.target === modal) {
                closeModal(modal.id);
            }
        });
    });

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            document.querySelectorAll('.modal.is-open').forEach(modal => closeModal(modal.id));
        }
    });
}

function confirmAction({ title, description, confirmLabel = 'Confirm', tone = 'danger' }) {
    const modal = document.getElementById('confirm-modal');
    if (!modal) return Promise.resolve(window.confirm(description || title));

    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-description').textContent = description;

    const confirmBtn = document.getElementById('confirm-accept-btn');
    confirmBtn.textContent = confirmLabel;
    confirmBtn.className = tone === 'primary' ? 'btn btn-primary' : 'btn btn-danger';

    openModal('confirm-modal');

    return new Promise(resolve => {
        appState.admin.confirmResolver = resolve;
    });
}

function resolveConfirm(result) {
    if (typeof appState.admin.confirmResolver === 'function') {
        appState.admin.confirmResolver(result);
        appState.admin.confirmResolver = null;
    }
    closeModal('confirm-modal');
}

function renderPagination(containerId, currentPage, totalPages, onPageChange) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (totalPages <= 1) {
        container.innerHTML = '';
        return;
    }

    const pages = [];
    for (let page = 1; page <= totalPages; page += 1) {
        pages.push(`<button type="button" class="${page === currentPage ? 'is-active' : ''}" data-page="${page}">${page}</button>`);
    }

    container.innerHTML = pages.join('');
    container.querySelectorAll('button').forEach(button => {
        button.addEventListener('click', () => onPageChange(Number(button.dataset.page)));
    });
}

function renderTableLoading(tbodyId, columns) {
    const tbody = document.getElementById(tbodyId);
    if (!tbody) return;
    tbody.innerHTML = `
        <tr>
            <td colspan="${columns}" class="loading-row">
                <div class="loading-inline"></div>
            </td>
        </tr>
    `;
}

function createEmptyState(icon, title, description, colspan = 1) {
    return `
        <tr>
            <td colspan="${colspan}" class="table-empty">
                <i data-lucide="${icon}"></i>
                <h3>${escapeHtml(title)}</h3>
                <p>${escapeHtml(description)}</p>
            </td>
        </tr>
    `;
}

function createErrorState(message, colspan = 1) {
    return `
        <tr>
            <td colspan="${colspan}" class="table-error">
                <i data-lucide="octagon-alert"></i>
                <p>${escapeHtml(message)}</p>
            </td>
        </tr>
    `;
}

function paginate(items, page, pageSize) {
    const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
    const safePage = Math.min(Math.max(page, 1), totalPages);
    const start = (safePage - 1) * pageSize;
    return {
        page: safePage,
        totalPages,
        items: items.slice(start, start + pageSize)
    };
}

function getCategoryFromName(name) {
    const productName = String(name || '').toLowerCase();
    if (productName.includes('cashew')) return 'Cashew';
    if (productName.includes('almond')) return 'Almond';
    if (productName.includes('pistachio')) return 'Pistachio';
    if (productName.includes('raisin') || productName.includes('kishmish')) return 'Raisin';
    if (productName.includes('date') || productName.includes('anjeer')) return 'Date';
    if (productName.includes('walnut')) return 'Walnut';
    return 'Other';
}

function getProductImage(imageUrl) {
    return imageUrl && String(imageUrl).trim() ? String(imageUrl).trim() : FALLBACK_IMAGE;
}

function enforceViewportLock() {
    if (!('ontouchstart' in window) && navigator.maxTouchPoints < 1) return;

    let lastTouchEnd = 0;

    document.addEventListener('gesturestart', event => event.preventDefault(), { passive: false });
    document.addEventListener('gesturechange', event => event.preventDefault(), { passive: false });
    document.addEventListener('gestureend', event => event.preventDefault(), { passive: false });

    document.addEventListener('touchmove', event => {
        if (event.scale && event.scale !== 1) {
            event.preventDefault();
        }
    }, { passive: false });

    document.addEventListener('touchend', event => {
        const now = Date.now();
        if (now - lastTouchEnd <= 300) {
            event.preventDefault();
        }
        lastTouchEnd = now;
    }, { passive: false });

    const resetZoom = () => {
        const scale = window.visualViewport?.scale || 1;
        if (Math.abs(scale - 1) < 0.01) {
            sessionStorage.removeItem('sai_traders_zoom_reset');
            return;
        }

        if (!sessionStorage.getItem('sai_traders_zoom_reset')) {
            sessionStorage.setItem('sai_traders_zoom_reset', '1');
            window.location.reload();
        }
    };

    window.visualViewport?.addEventListener('resize', resetZoom);
    window.addEventListener('pageshow', resetZoom);
}

window.closeModal = closeModal;

bindModalControls();
document.addEventListener('DOMContentLoaded', () => {
    enforceViewportLock();
    applyTheme(getSavedTheme());
    if (typeof initStorefront === 'function') initStorefront();
    if (typeof initAdminDashboard === 'function') initAdminDashboard();
    if (typeof updateCheckoutPaymentMode === 'function') updateCheckoutPaymentMode();
    iconRefresh();
});
