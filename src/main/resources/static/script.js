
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

function initStorefront() {
    const grid = document.getElementById('product-grid');
    if (!grid) return;

    bindStorefrontEvents();
    fetchProducts();
    updateCartUI();
}

function bindStorefrontEvents() {
    document.getElementById('theme-toggle')?.addEventListener('click', cycleTheme);
    document.getElementById('search-bar')?.addEventListener('input', debounce(event => handleSearch(event.target.value), 220));
    document.getElementById('clear-search-btn')?.addEventListener('click', clearSearch);
    document.getElementById('cart-toggle')?.addEventListener('click', showCart);
    document.getElementById('cart-close')?.addEventListener('click', hideCart);
    document.getElementById('cart-overlay')?.addEventListener('click', hideCart);
    document.querySelector('.menu-toggle')?.addEventListener('click', toggleMenu);
    document.getElementById('checkout-form')?.addEventListener('submit', submitCheckoutOrder);

    ['checkout-name', 'checkout-phone', 'checkout-address'].forEach(id => {
        document.getElementById(id)?.addEventListener('input', () => clearCheckoutError(id));
    });

    document.querySelectorAll('input[name="checkout-payment-mode"]').forEach(input => {
        input.addEventListener('change', updateCheckoutPaymentMode);
    });

    window.addEventListener('scroll', () => {
        const nav = document.querySelector('.navbar');
        if (!nav) return;
        nav.classList.toggle('sticky', window.scrollY > 40);
    });
}

function updateSearchResultsBar(term, count) {
    const bar = document.getElementById('search-results-bar');
    const title = document.getElementById('search-results-title');
    const copy = document.getElementById('search-results-copy');
    const grid = document.getElementById('product-grid');
    if (!bar || !title || !copy) return;

    if (!term) {
        bar.hidden = true;
        grid?.classList.remove('is-filtered');
        return;
    }

    bar.hidden = false;
    grid?.classList.add('is-filtered');
    title.textContent = `Search results for "${term}"`;
    copy.textContent = `${count} product${count === 1 ? '' : 's'} found`;
}

function clearSearch() {
    const input = document.getElementById('search-bar');
    if (input) {
        input.value = '';
    }
    handleSearch('');
}

function showSkeletons() {
    const grid = document.getElementById('product-grid');
    if (!grid) return;

    grid.innerHTML = Array.from({ length: 8 }).map(() => `
        <div class="skeleton-card">
            <div class="skeleton-img"></div>
            <div class="skeleton-text" style="width: 70%"></div>
            <div class="skeleton-text" style="width: 40%"></div>
            <div class="skeleton-text" style="width: 55%"></div>
        </div>
    `).join('');
}

async function fetchProducts() {
    showSkeletons();

    try {
        const response = await fetch('/api/products');
        if (!response.ok) throw new Error('Unable to fetch products');
        appState.store.allProducts = await response.json();
    } catch (error) {
        console.error(error);
        appState.store.allProducts = [
            { id: 1, name: 'Premium Jumbo Cashews', price: 840, stock: 100, imageUrl: 'https://images.unsplash.com/photo-1553181239-260389a05842?w=800&q=80', isBestSeller: true },
            { id: 2, name: 'California Shelled Almonds', price: 880, stock: 150, imageUrl: 'https://images.unsplash.com/photo-1508061461508-cb18c242f556?w=800&q=80', isBestSeller: true },
            { id: 3, name: 'Afghan Golden Kishmish', price: 480, stock: 200, imageUrl: 'https://images.unsplash.com/photo-1623428187969-5da2dcea5ebf?w=800&q=80' },
            { id: 4, name: 'Premium Black Raisins', price: 500, stock: 20, imageUrl: 'https://images.unsplash.com/photo-1623428187969-5da2dcea5ebf?w=800&q=80' },
            { id: 5, name: 'Turkish Dried Anjeer', price: 1120, stock: 0, imageUrl: 'https://images.unsplash.com/photo-1623428187969-5da2dcea5ebf?w=800&q=80' },
            { id: 6, name: 'Chilean Walnut Kernels', price: 1280, stock: 80, imageUrl: 'https://images.unsplash.com/photo-1553181239-260389a05842?w=800&q=80' }
        ];
    }

    appState.store.filteredProducts = [...appState.store.allProducts];
    renderProducts(appState.store.filteredProducts);
    updateCartUI();
}

function renderProducts(products) {
    const productGrid = document.getElementById('product-grid');
    if (!productGrid) return;

    if (!products.length) {
        productGrid.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
                <i data-lucide="search-x"></i>
                <h3>No products found</h3>
                <p>Try a different keyword or category.</p>
            </div>
        `;
        iconRefresh();
        return;
    }

    productGrid.innerHTML = products.map(product => {
        let badge = '';
        if (product.isBestSeller) badge = '<span class="badge-label badge-best">Best Seller</span>';
        else if (Number(product.stock) === 0) badge = '<span class="badge-label badge-stock">Out of Stock</span>';
        else if (Number(product.stock) < 30) badge = '<span class="badge-label badge-limited">Limited Stock</span>';

        const defaultWeight = getWeightOptionById('1kg');

        return `
            <article class="product-card">
                <div class="product-image-container">
                    ${badge}
                    <img src="${escapeHtml(getProductImage(product.imageUrl))}" alt="${escapeHtml(product.name)}" class="product-image" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}'">
                </div>
                <div class="product-info">
                    <h3 class="product-name">${escapeHtml(product.name)}</h3>
                    <div class="product-rating">
                        ${Array.from({ length: 5 }).map((_, index) => `<i data-lucide="star" style="width:14px;fill:${index < 4 ? '#f59e0b' : 'none'}"></i>`).join('')}
                        <span style="margin-left:6px;color:var(--text-light);font-size:0.82rem;">(4.9)</span>
                    </div>
                    <p class="product-price" id="product-price-${Number(product.id)}">${formatCurrency(getPackPrice(product.price, defaultWeight.id))} <span>${defaultWeight.label}</span></p>
                    <div class="product-pack-controls product-weight-control">
                        <span class="product-pack-label">Select pack size</span>
                        <div class="weight-chip-group" role="list" aria-label="Select pack size for ${escapeHtml(product.name)}">
                            ${WEIGHT_OPTIONS.map(option => `
                                <button
                                    type="button"
                                    class="weight-chip ${option.id === defaultWeight.id ? 'is-active' : ''}"
                                    data-product-id="${Number(product.id)}"
                                    data-weight-id="${option.id}"
                                    onclick="setProductWeight(${Number(product.id)}, '${option.id}')"
                                >
                                    ${option.label}
                                </button>
                            `).join('')}
                        </div>
                        <input type="hidden" id="weight-option-${Number(product.id)}" value="${defaultWeight.id}">
                    </div>
                </div>
                <div class="card-actions">
                    <button type="button" onclick="addToCart(${Number(product.id)})" class="btn-cart" ${Number(product.stock) <= 0 ? 'disabled' : ''}>Add to Cart</button>
                    <button type="button" onclick="buyNow(${Number(product.id)})" class="btn-buy" ${Number(product.stock) <= 0 ? 'disabled' : ''}>Buy Now</button>
                </div>
            </article>
        `;
    }).join('');

    iconRefresh();
}

function filterCategory(category, element) {
    appState.store.currentCategory = category;
    document.querySelectorAll('.filter-btn').forEach(button => button.classList.remove('active'));
    element?.classList.add('active');

    if (category === 'all') {
        appState.store.filteredProducts = [...appState.store.allProducts];
    } else {
        appState.store.filteredProducts = appState.store.allProducts.filter(product => product.name.includes(category));
    }

    renderProducts(appState.store.filteredProducts);
}

function handleSort(criteria) {
    const products = [...appState.store.filteredProducts];
    if (criteria === 'low') products.sort((a, b) => a.price - b.price);
    if (criteria === 'high') products.sort((a, b) => b.price - a.price);
    renderProducts(products);
}

async function handleSearch(query) {
    const term = query.trim().toLowerCase();
    const hero = document.querySelector('.hero');
    const badges = document.querySelector('.trust-badges');

    hero?.style.setProperty('display', term ? 'none' : 'grid');
    badges?.style.setProperty('display', term ? 'none' : 'grid');

    if (!term) {
        appState.store.filteredProducts = [...appState.store.allProducts];
        updateSearchResultsBar('', appState.store.filteredProducts.length);
        renderProducts(appState.store.filteredProducts);
        return;
    }

    try {
        const response = await fetch(`/api/products/search?keyword=${encodeURIComponent(term)}`);
        if (!response.ok) throw new Error('Search request failed');
        appState.store.filteredProducts = await response.json();
    } catch (error) {
        appState.store.filteredProducts = appState.store.allProducts.filter(product => product.name.toLowerCase().includes(term));
    }

    updateSearchResultsBar(query.trim(), appState.store.filteredProducts.length);
    renderProducts(appState.store.filteredProducts);
}
function saveCart() {
    localStorage.setItem('sai_traders_cart', JSON.stringify(appState.store.cart));
}

function getSelectedWeightSelection(productId) {
    const product = appState.store.allProducts.find(item => Number(item.id) === Number(productId));
    if (!product) return null;

    const selectedId = document.getElementById(`weight-option-${Number(productId)}`)?.value || '1kg';
    const option = getWeightOptionById(selectedId);

    return {
        product,
        option,
        quantity: 1,
        unitPrice: getPackPrice(product.price, option.id)
    };
}

function setProductWeight(productId, weightId) {
    const input = document.getElementById(`weight-option-${Number(productId)}`);
    if (input) {
        input.value = weightId;
    }

    document.querySelectorAll(`.weight-chip[data-product-id="${Number(productId)}"]`).forEach(button => {
        button.classList.toggle('is-active', button.dataset.weightId === weightId);
    });

    updateProductWeight(productId);
}

function updateProductWeight(productId) {
    const selection = getSelectedWeightSelection(productId);
    if (!selection) return;

    const priceNode = document.getElementById(`product-price-${Number(productId)}`);
    if (!priceNode) return;

    if (selection.option.isBulk) {
        priceNode.innerHTML = `Bulk order <span>Contact on WhatsApp</span>`;
        return;
    }

    priceNode.innerHTML = `${formatCurrency(selection.unitPrice)} <span>${selection.option.label}</span>`;
}

function addToCart(productId) {
    const selection = getSelectedWeightSelection(productId);
    if (!selection) return;

    if (selection.option.isBulk) {
        const message = `*Bulk Order Request - Sai Traders*\n\nI want to place a bulk order for:\n- *${selection.product.name}*\nRequested quantity: *More than 2 kg*\n\nPlease share wholesale pricing and availability.`;
        window.open(`https://wa.me/919637324010?text=${encodeURIComponent(message)}`, '_blank');
        return;
    }

    const cartKey = makeCartItemKey(selection.product.id, selection.option.id);
    const existing = appState.store.cart.find(item => item.cartKey === cartKey);

    if (existing) {
        existing.quantity += 1;
    } else {
        appState.store.cart.push({
            ...selection.product,
            cartKey,
            quantity: 1,
            weightId: selection.option.id,
            weightLabel: selection.option.label,
            weightKg: selection.option.multiplier,
            unitPrice: selection.unitPrice
        });
    }

    saveCart();
    updateCartUI();
    showCart();
}

function updateQuantity(cartKey, delta) {
    const item = appState.store.cart.find(product => product.cartKey === cartKey);
    if (!item) return;

    item.quantity += delta;
    if (item.quantity <= 0) {
        removeFromCart(cartKey);
        return;
    }

    saveCart();
    updateCartUI();
}

function removeFromCart(cartKey) {
    appState.store.cart = appState.store.cart.filter(item => item.cartKey !== cartKey);
    saveCart();
    updateCartUI();
}

function updateCartUI() {
    const cartCount = document.getElementById('cart-count');
    const cartContainer = document.getElementById('cart-items-container');
    const cartTotal = document.getElementById('cart-total-price');

    if (!cartContainer || !cartCount || !cartTotal) return;

    let total = 0;
    let count = 0;

    if (!appState.store.cart.length) {
        cartContainer.innerHTML = `
            <div class="empty-cart">
                <i data-lucide="shopping-bag"></i>
                <p>Your cart is empty.</p>
                <button type="button" class="btn btn-secondary" onclick="hideCart()">Continue Shopping</button>
            </div>
        `;
    } else {
        cartContainer.innerHTML = appState.store.cart.map(item => {
            total += Number(item.unitPrice) * Number(item.quantity);
            count += Number(item.quantity);
            return `
                <div class="cart-item">
                    <img src="${escapeHtml(getProductImage(item.imageUrl))}" alt="${escapeHtml(item.name)}" class="cart-item-img" onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}'">
                    <div class="cart-item-info">
                        <h4>${escapeHtml(item.name)}</h4>
                        <p class="cart-item-meta">${escapeHtml(item.weightLabel)} per pack</p>
                        <div class="cart-item-qty">
                            <button type="button" class="qty-btn" onclick="updateQuantity('${item.cartKey}', -1)">-</button>
                            <span>${Number(item.quantity)}</span>
                            <button type="button" class="qty-btn" onclick="updateQuantity('${item.cartKey}', 1)">+</button>
                            <span class="cart-item-price" style="margin-left:auto;">${formatCurrency(Number(item.unitPrice) * Number(item.quantity))}</span>
                        </div>
                    </div>
                    <button type="button" onclick="removeFromCart('${item.cartKey}')" class="icon-btn" aria-label="Remove item">
                        <i data-lucide="trash-2"></i>
                    </button>
                </div>
            `;
        }).join('');
    }

    cartCount.textContent = String(count);
    cartTotal.textContent = formatCurrency(total);
    iconRefresh();
}

function showCart() {
    document.getElementById('cart-sidebar')?.classList.add('active');
    document.getElementById('cart-overlay')?.classList.add('active');
    document.body.classList.add('modal-open');
}

function hideCart() {
    document.getElementById('cart-sidebar')?.classList.remove('active');
    document.getElementById('cart-overlay')?.classList.remove('active');
    if (!document.querySelector('.modal.is-open')) {
        document.body.classList.remove('modal-open');
    }
}

function toggleMenu() {
    document.querySelector('.nav-links')?.classList.toggle('active');
}

function getCheckoutItems() {
    return Array.isArray(appState.store.checkoutItems) && appState.store.checkoutItems.length
        ? appState.store.checkoutItems
        : appState.store.cart;
}

async function checkoutWhatsApp() {
    if (!appState.store.cart.length) {
        showToast('Add at least one item before checkout.', 'error');
        return;
    }

    appState.store.checkoutItems = null;
    populateCheckoutSummary();
    resetCheckoutPaymentMode('Cash on Delivery');
    hideCart();
    openModal('checkout-modal');
}

function clearCheckoutError(id) {
    const input = document.getElementById(id);
    const error = document.getElementById(`${id}-error`);
    input?.closest('.form-group')?.classList.remove('is-invalid');
    if (error) error.textContent = '';
}

function setCheckoutError(id, message) {
    const input = document.getElementById(id);
    const error = document.getElementById(`${id}-error`);
    input?.closest('.form-group')?.classList.add('is-invalid');
    if (error) error.textContent = message;
}

function getSelectedPaymentMode() {
    return document.querySelector('input[name="checkout-payment-mode"]:checked')?.value || 'Cash on Delivery';
}

function resetCheckoutPaymentMode(mode = 'Cash on Delivery') {
    const input = document.querySelector(`input[name="checkout-payment-mode"][value="${mode}"]`);
    if (input) {
        input.checked = true;
    }
    updateCheckoutPaymentMode();
}

function updateCheckoutPaymentMode() {
    const paymentMode = getSelectedPaymentMode();
    const qrPanel = document.getElementById('payment-qr-panel');

    document.querySelectorAll('.payment-option').forEach(option => {
        const input = option.querySelector('input');
        option.classList.toggle('is-active', input?.checked);
    });

    if (qrPanel) {
        qrPanel.hidden = paymentMode !== 'Online UPI';
    }
}

function populateCheckoutSummary() {
    const checkoutItems = getCheckoutItems();
    const totalPacks = checkoutItems.reduce((sum, item) => sum + Number(item.quantity), 0);
    const totalWeightKg = checkoutItems.reduce((sum, item) => sum + (Number(item.weightKg || 0) * Number(item.quantity)), 0);
    const totalPrice = checkoutItems.reduce((sum, item) => sum + Number(item.unitPrice) * Number(item.quantity), 0);
    document.getElementById('checkout-total-items').textContent = `${totalPacks} packs`;
    document.getElementById('checkout-total-weight').textContent = formatWeight(totalWeightKg);
    document.getElementById('checkout-total-price').textContent = formatCurrency(totalPrice);
    document.getElementById('checkout-summary-list').innerHTML = checkoutItems.map(item => `
        <div class="checkout-summary-item">
            <span>${escapeHtml(item.name)} x ${Number(item.quantity)} (${escapeHtml(item.weightLabel)})</span>
            <strong>${formatCurrency(Number(item.unitPrice) * Number(item.quantity))}</strong>
        </div>
    `).join('');
}

function validateCheckoutForm() {
    ['checkout-name', 'checkout-phone', 'checkout-address'].forEach(clearCheckoutError);

    const customerName = document.getElementById('checkout-name').value.trim();
    const phone = document.getElementById('checkout-phone').value.trim();
    const address = document.getElementById('checkout-address').value.trim();
    let valid = true;

    if (!customerName) {
        setCheckoutError('checkout-name', 'Full name is required.');
        valid = false;
    }

    if (!/^[6-9]\d{9}$/.test(phone)) {
        setCheckoutError('checkout-phone', 'Enter a valid 10-digit mobile number.');
        valid = false;
    }

    if (address.length < 10) {
        setCheckoutError('checkout-address', 'Delivery address must be detailed enough for delivery.');
        valid = false;
    }

    return valid;
}

async function submitCheckoutOrder(event) {
    event.preventDefault();
    if (!validateCheckoutForm()) {
        showToast('Please complete your order details.', 'error');
        return;
    }

    const submitButton = document.getElementById('checkout-submit-btn');
    const customerName = document.getElementById('checkout-name').value.trim();
    const phone = document.getElementById('checkout-phone').value.trim();
    const address = document.getElementById('checkout-address').value.trim();
    const checkoutItems = getCheckoutItems();
    const paymentMode = getSelectedPaymentMode();
    const productDetails = checkoutItems.map(item => `${item.name} (${item.quantity} x ${item.weightLabel})`).join(', ');
    const totalPacks = checkoutItems.reduce((sum, item) => sum + Number(item.quantity), 0);
    const totalWeightKg = checkoutItems.reduce((sum, item) => sum + (Number(item.weightKg || 0) * Number(item.quantity)), 0);
    const totalPrice = checkoutItems.reduce((sum, item) => sum + Number(item.unitPrice) * Number(item.quantity), 0);

    const payload = {
        customerName,
        phone,
        address,
        productDetails,
        totalQuantity: Number(totalWeightKg.toFixed(2)),
        totalPrice,
        paymentMethod: paymentMode,
        status: 'Pending'
    };

    setLoadingButton(submitButton, true, 'Sending...');

    try {
        const response = await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) throw new Error('Order creation failed');

        let message = `*New Order - Sai Traders*\n\n`;
        message += `*Customer:* ${customerName}\n`;
        message += `*Mobile:* ${phone}\n`;
        message += `*Address:* ${address}\n`;
        message += `*Payment:* ${paymentMode}\n`;
        if (paymentMode === 'Online UPI') {
            message += `*Payment Status:* Paid successfully online\n`;
            message += `*Note:* I am sending my payment screenshot in WhatsApp.\n`;
        }
        message += `\n`;
        message += `*Order Items*\n`;
        checkoutItems.forEach(item => {
            message += `- *${item.name}*\n  Pack: ${item.weightLabel}\n  Packs: ${item.quantity}\n  Total Weight: ${formatWeight(Number(item.weightKg) * Number(item.quantity))}\n  Price: ${formatCurrency(Number(item.unitPrice) * Number(item.quantity))}\n`;
        });
        message += `\n*Total Packs:* ${totalPacks}`;
        message += `\n*Total Weight:* ${formatWeight(totalWeightKg)}`;
        message += `\n*Grand Total:* ${formatCurrency(totalPrice)}`;
        message += paymentMode === 'Online UPI'
            ? `\n\nPayment completed successfully. Please verify after I attach the screenshot.`
            : `\n\nPlease confirm this order.`;

        if (appState.store.checkoutItems) {
            appState.store.checkoutItems = null;
        } else {
            appState.store.cart = [];
            saveCart();
            updateCartUI();
        }
        hideCart();
        document.getElementById('checkout-form').reset();
        resetCheckoutPaymentMode('Cash on Delivery');
        closeModal('checkout-modal');
        showToast('Order sent to WhatsApp successfully.', 'success');
        window.open(`https://wa.me/919637324010?text=${encodeURIComponent(message)}`, '_blank');
    } catch (error) {
        console.error(error);
        showToast('Failed to place order. Please try again.', 'error');
    } finally {
        setLoadingButton(submitButton, false);
    }
}

function buyNow(productId) {
    const selection = getSelectedWeightSelection(productId);
    if (!selection) return;

    appState.store.checkoutItems = [{
        ...selection.product,
        cartKey: `buy-now-${Number(selection.product.id)}-${selection.option.id}-${Date.now()}`,
        quantity: 1,
        weightId: selection.option.id,
        weightLabel: selection.option.label,
        weightKg: selection.option.multiplier || 0,
        unitPrice: selection.unitPrice
    }];

    populateCheckoutSummary();
    resetCheckoutPaymentMode('Cash on Delivery');
    hideCart();
    openModal('checkout-modal');
}

function initAdminDashboard() {
    if (!document.body.classList.contains('admin-layout')) return;

    bindAdminEvents();
    loadDashboardStats();
    loadAdminProducts();
    loadOrders();
}

function bindAdminEvents() {
    document.querySelectorAll('.sidebar-link').forEach(button => {
        button.addEventListener('click', () => setAdminSection(button.dataset.section));
    });

    document.querySelectorAll('[data-jump-section]').forEach(button => {
        button.addEventListener('click', () => setAdminSection(button.dataset.jumpSection));
    });

    document.getElementById('sidebar-toggle')?.addEventListener('click', toggleAdminSidebar);
    document.getElementById('admin-backdrop')?.addEventListener('click', closeAdminSidebar);
    document.getElementById('add-product-btn')?.addEventListener('click', () => openProductModal('add'));
    document.getElementById('product-search')?.addEventListener('input', debounce(event => {
        appState.admin.productQuery = event.target.value.trim().toLowerCase();
        appState.admin.productPage = 1;
        renderAdminProducts();
    }, 180));

    document.getElementById('order-search')?.addEventListener('input', debounce(event => {
        appState.admin.orderQuery = event.target.value.trim().toLowerCase();
        appState.admin.orderPage = 1;
        renderOrders();
    }, 180));

    document.getElementById('order-status-filter')?.addEventListener('change', event => {
        appState.admin.orderStatus = event.target.value;
        appState.admin.orderPage = 1;
        renderOrders();
    });

    document.getElementById('export-orders-btn')?.addEventListener('click', exportOrders);
    document.getElementById('product-form')?.addEventListener('submit', submitProductForm);

    ['p-name', 'p-price', 'p-stock', 'p-image'].forEach(id => {
        document.getElementById(id)?.addEventListener('input', () => clearFieldError(id));
    });

    document.getElementById('confirm-cancel-btn')?.addEventListener('click', () => resolveConfirm(false));
    document.getElementById('confirm-accept-btn')?.addEventListener('click', () => resolveConfirm(true));
}

function toggleAdminSidebar() {
    const sidebar = document.getElementById('admin-sidebar');
    const backdrop = document.getElementById('admin-backdrop');
    if (!sidebar || !backdrop) return;
    const shouldOpen = !sidebar.classList.contains('is-open');
    sidebar.classList.toggle('is-open', shouldOpen);
    backdrop.classList.toggle('is-visible', shouldOpen);
}

function closeAdminSidebar() {
    document.getElementById('admin-sidebar')?.classList.remove('is-open');
    document.getElementById('admin-backdrop')?.classList.remove('is-visible');
}

function setAdminSection(section) {
    const titleMap = {
        overview: {
            title: 'Dashboard Overview',
            subtitle: 'Track sales, inventory, and customer orders in one place.'
        },
        products: {
            title: 'Inventory Management',
            subtitle: 'Review catalog health, search products, and edit stock cleanly.'
        },
        orders: {
            title: 'Order Operations',
            subtitle: 'Manage order progress, customer details, and exports.'
        }
    };

    appState.admin.currentSection = section;
    document.querySelectorAll('[data-section-panel]').forEach(panel => {
        panel.hidden = panel.dataset.sectionPanel !== section;
    });
    document.querySelectorAll('.sidebar-link').forEach(button => {
        button.classList.toggle('is-active', button.dataset.section === section);
    });

    document.getElementById('section-title').textContent = titleMap[section]?.title || 'Admin Dashboard';
    document.getElementById('section-subtitle').textContent = titleMap[section]?.subtitle || '';

    if (section === 'overview') {
        renderCharts();
    }

    closeAdminSidebar();
}

async function loadDashboardStats() {
    try {
        const response = await fetch('/admin/api/stats');
        if (!response.ok) throw new Error('Failed to fetch dashboard stats');
        const stats = await response.json();
        document.getElementById('stat-total-products').textContent = Number(stats.totalProducts || 0);
        document.getElementById('stat-total-orders').textContent = Number(stats.totalOrders || 0);
        document.getElementById('stat-total-revenue').textContent = formatCurrency(stats.totalRevenue || 0);
        document.getElementById('stat-low-stock').textContent = Number(stats.lowStockCount || 0);
    } catch (error) {
        console.error(error);
        showToast('Unable to load dashboard stats.', 'error');
    }
}
async function loadAdminProducts() {
    renderTableLoading('admin-product-list', 5);

    try {
        const response = await fetch('/api/products');
        if (!response.ok) throw new Error('Failed to fetch products');
        appState.admin.products = await response.json();
        appState.store.allProducts = appState.admin.products;
        renderAdminProducts();
        renderOverviewInsights();
        renderCharts();
    } catch (error) {
        console.error(error);
        document.getElementById('admin-product-list').innerHTML = createErrorState('Failed to load products.', 5);
        iconRefresh();
    }
}

function getFilteredAdminProducts() {
    const query = appState.admin.productQuery;
    return appState.admin.products.filter(product => {
        if (!query) return true;
        return String(product.name || '').toLowerCase().includes(query);
    });
}

function getProductStatus(product) {
    if (Number(product.stock) <= 0) {
        return { label: 'Out of Stock', className: 'status-cancelled' };
    }
    if (Number(product.stock) < 50) {
        return { label: 'Low Stock', className: 'status-pending' };
    }
    return { label: 'Healthy', className: 'status-completed' };
}

function renderAdminProducts() {
    const tbody = document.getElementById('admin-product-list');
    if (!tbody) return;

    const filtered = getFilteredAdminProducts();
    const pageData = paginate(filtered, appState.admin.productPage, appState.admin.productPageSize);
    appState.admin.productPage = pageData.page;

    if (!filtered.length) {
        tbody.innerHTML = createEmptyState('package-search', 'No products found', 'Try a different product name or add a new item.', 5);
    } else {
        tbody.innerHTML = pageData.items.map(product => {
            const status = getProductStatus(product);
            return `
                <tr>
                    <td>
                        <div class="table-product">
                            <img src="${escapeHtml(getProductImage(product.imageUrl))}" alt="${escapeHtml(product.name)}" onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}'">
                            <div>
                                <strong>${escapeHtml(product.name)}</strong>
                                <div class="table-summary">Category: ${escapeHtml(getCategoryFromName(product.name))}</div>
                            </div>
                        </div>
                    </td>
                    <td><strong>${formatCurrency(product.price)}</strong></td>
                    <td>${Number(product.stock)} kg</td>
                    <td><span class="status-badge ${status.className}">${status.label}</span></td>
                    <td>
                        <div class="actions-row">
                            <button type="button" class="btn btn-secondary" onclick="openProductModal('edit', ${Number(product.id)})">Edit</button>
                            <button type="button" class="btn btn-danger" onclick="deleteProduct(${Number(product.id)})">Delete</button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    document.getElementById('product-table-summary').textContent = filtered.length
        ? `Showing ${pageData.items.length} of ${filtered.length} products`
        : 'No product records to show';

    renderPagination('product-pagination', pageData.page, pageData.totalPages, nextPage => {
        appState.admin.productPage = nextPage;
        renderAdminProducts();
    });

    iconRefresh();
}

function openProductModal(mode, productId = null) {
    clearProductValidation();
    const title = document.getElementById('product-modal-title');
    const form = document.getElementById('product-form');
    if (!title || !form) return;

    form.reset();
    document.getElementById('p-id').value = '';

    if (mode === 'edit') {
        const product = appState.admin.products.find(item => Number(item.id) === Number(productId));
        if (!product) return;
        title.textContent = 'Edit Product';
        document.getElementById('p-id').value = product.id;
        document.getElementById('p-name').value = product.name || '';
        document.getElementById('p-price').value = product.price || '';
        document.getElementById('p-stock').value = product.stock || '';
        document.getElementById('p-image').value = product.imageUrl || '';
    } else {
        title.textContent = 'Add Product';
    }

    openModal('product-modal');
}

function clearFieldError(id) {
    const input = document.getElementById(id);
    const error = document.getElementById(`${id}-error`);
    input?.closest('.form-group')?.classList.remove('is-invalid');
    if (error) error.textContent = '';
}

function setFieldError(id, message) {
    const input = document.getElementById(id);
    const error = document.getElementById(`${id}-error`);
    input?.closest('.form-group')?.classList.add('is-invalid');
    if (error) error.textContent = message;
}

function clearProductValidation() {
    ['p-name', 'p-price', 'p-stock', 'p-image'].forEach(clearFieldError);
}

function validateProductForm() {
    clearProductValidation();

    const values = {
        name: document.getElementById('p-name').value.trim(),
        price: document.getElementById('p-price').value.trim(),
        stock: document.getElementById('p-stock').value.trim(),
        image: document.getElementById('p-image').value.trim()
    };

    let valid = true;

    if (!values.name) {
        setFieldError('p-name', 'Product name is required.');
        valid = false;
    }

    if (!values.price || Number(values.price) <= 0) {
        setFieldError('p-price', 'Enter a valid price greater than zero.');
        valid = false;
    }

    if (values.stock === '' || Number(values.stock) < 0) {
        setFieldError('p-stock', 'Stock cannot be negative.');
        valid = false;
    }

    if (values.image) {
        try {
            new URL(values.image);
        } catch {
            setFieldError('p-image', 'Image URL must be a valid absolute URL.');
            valid = false;
        }
    }

    return valid;
}

async function submitProductForm(event) {
    event.preventDefault();
    if (!validateProductForm()) {
        showToast('Please fix the highlighted product fields.', 'error');
        return;
    }

    const submitButton = document.getElementById('product-submit-btn');
    const id = document.getElementById('p-id').value;
    const payload = {
        name: document.getElementById('p-name').value.trim(),
        price: Number(document.getElementById('p-price').value),
        stock: Number(document.getElementById('p-stock').value),
        imageUrl: document.getElementById('p-image').value.trim()
    };

    setLoadingButton(submitButton, true, 'Saving...');

    try {
        const response = await fetch(id ? `/api/products/${id}` : '/api/products', {
            method: id ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) throw new Error('Failed to save product');

        closeModal('product-modal');
        await loadAdminProducts();
        await loadDashboardStats();
        showToast(id ? 'Product updated successfully.' : 'Product created successfully.', 'success');
    } catch (error) {
        console.error(error);
        showToast('Failed to save product.', 'error');
    } finally {
        setLoadingButton(submitButton, false);
    }
}

async function deleteProduct(id) {
    const confirmed = await confirmAction({
        title: 'Delete product?',
        description: 'This product will be permanently removed from the catalog.',
        confirmLabel: 'Delete product'
    });
    if (!confirmed) return;

    try {
        const response = await fetch(`/api/products/${id}`, { method: 'DELETE' });
        if (!response.ok) throw new Error('Delete failed');

        await loadAdminProducts();
        await loadDashboardStats();
        showToast('Product deleted successfully.', 'success');
    } catch (error) {
        console.error(error);
        showToast('Failed to delete product.', 'error');
    }
}

async function loadOrders() {
    renderTableLoading('admin-order-list', 7);

    try {
        const response = await fetch('/admin/api/orders');
        if (!response.ok) throw new Error('Failed to fetch orders');
        appState.admin.orders = await response.json();
        renderOrders();
        renderOverviewInsights();
        renderCharts();
    } catch (error) {
        console.error(error);
        document.getElementById('admin-order-list').innerHTML = createErrorState('Failed to load orders.', 7);
        iconRefresh();
    }
}

function getFilteredOrders() {
    const query = appState.admin.orderQuery;
    const status = appState.admin.orderStatus;

    return appState.admin.orders.filter(order => {
        const matchesQuery = !query || [
            order.customerName,
            order.phone,
            order.productDetails,
            String(order.id)
        ].some(value => String(value || '').toLowerCase().includes(query));

        const matchesStatus = status === 'all' || order.status === status;
        return matchesQuery && matchesStatus;
    });
}

function renderOrders() {
    const tbody = document.getElementById('admin-order-list');
    if (!tbody) return;

    const filtered = getFilteredOrders();
    const pageData = paginate(filtered, appState.admin.orderPage, appState.admin.orderPageSize);
    appState.admin.orderPage = pageData.page;

    if (!filtered.length) {
        tbody.innerHTML = createEmptyState('shopping-bag', 'No orders found', 'Try a broader search or a different status filter.', 7);
    } else {
        tbody.innerHTML = pageData.items.map(order => `
            <tr>
                <td><strong>#${Number(order.id)}</strong></td>
                <td>
                    <div class="order-customer">
                        <strong>${escapeHtml(order.customerName)}</strong>
                        <span class="table-summary">${escapeHtml(order.phone)}</span>
                    </div>
                </td>
                <td><div title="${escapeHtml(order.productDetails)}">${escapeHtml(order.productDetails)}</div></td>
                <td><strong>${formatCurrency(order.totalPrice)}</strong></td>
                <td><span class="status-badge status-${String(order.status || '').toLowerCase()}">${escapeHtml(order.status)}</span></td>
                <td>${new Date(order.orderDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                <td>
                    <div class="actions-row">
                        <button type="button" class="btn btn-secondary" onclick="openOrderModal(${Number(order.id)})">View</button>
                        <button type="button" class="btn btn-danger" onclick="deleteOrder(${Number(order.id)})">Delete</button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    document.getElementById('order-table-summary').textContent = filtered.length
        ? `Showing ${pageData.items.length} of ${filtered.length} orders`
        : 'No order records to show';

    renderPagination('order-pagination', pageData.page, pageData.totalPages, nextPage => {
        appState.admin.orderPage = nextPage;
        renderOrders();
    });

    iconRefresh();
}
function renderOverviewInsights() {
    renderLowStockList();
    renderOrderInsights();
}

function renderLowStockList() {
    const container = document.getElementById('low-stock-list');
    if (!container) return;

    const lowStock = [...appState.admin.products]
        .filter(product => Number(product.stock) < 50)
        .sort((a, b) => Number(a.stock) - Number(b.stock))
        .slice(0, 4);

    if (!lowStock.length) {
        container.innerHTML = `
            <div class="empty-state">
                <i data-lucide="badge-check"></i>
                <h3>Inventory looks healthy</h3>
                <p>No low-stock products need attention right now.</p>
            </div>
        `;
        iconRefresh();
        return;
    }

    container.innerHTML = lowStock.map(product => {
        const status = getProductStatus(product);
        return `
            <div class="state-item">
                <div>
                    <h4>${escapeHtml(product.name)}</h4>
                    <small>${Number(product.stock)} kg remaining</small>
                </div>
                <span class="state-pill ${status.className.includes('cancelled') ? 'danger' : 'warning'}">${status.label}</span>
            </div>
        `;
    }).join('');

    iconRefresh();
}

function renderOrderInsights() {
    const container = document.getElementById('order-insights');
    if (!container) return;

    const total = appState.admin.orders.length;
    const pending = appState.admin.orders.filter(order => order.status === 'Pending').length;
    const completed = appState.admin.orders.filter(order => order.status === 'Completed').length;
    const recent = [...appState.admin.orders]
        .sort((a, b) => new Date(b.orderDate) - new Date(a.orderDate))
        .slice(0, 2);

    if (!total) {
        container.innerHTML = `
            <div class="empty-state">
                <i data-lucide="clipboard-x"></i>
                <h3>No orders yet</h3>
                <p>Orders will appear here once customers start purchasing.</p>
            </div>
        `;
        iconRefresh();
        return;
    }

    const recentMarkup = recent.map(order => `
        <div class="order-card">
            <div>
                <strong>#${Number(order.id)} • ${escapeHtml(order.customerName)}</strong>
                <div class="table-summary">${escapeHtml(order.productDetails)}</div>
            </div>
            <span class="status-badge status-${String(order.status || '').toLowerCase()}">${escapeHtml(order.status)}</span>
        </div>
    `).join('');

    container.innerHTML = `
        <div class="overview-metric">
            <div>
                <strong>${pending}</strong>
                <span>Pending orders</span>
            </div>
            <span class="state-pill warning">Action needed</span>
        </div>
        <div class="overview-metric">
            <div>
                <strong>${completed}</strong>
                <span>Completed orders</span>
            </div>
            <span class="state-pill success">Up to date</span>
        </div>
        ${recentMarkup}
    `;

    iconRefresh();
}

function renderCharts() {
    const salesCanvas = document.getElementById('salesChart');
    const productsCanvas = document.getElementById('productsChart');
    if (!salesCanvas || !productsCanvas || typeof Chart === 'undefined') return;

    const primary = getThemeColor('--primary', '#2f855a');
    const primaryDark = getThemeColor('--primary-dark', '#1f6b47');
    const secondarySoft = getThemeColor('--secondary-soft', '#2b5a49');
    const success = getThemeColor('--success', '#237a52');
    const info = getThemeColor('--info', '#2f7d6b');
    const textLight = getThemeColor('--text-light', '#5b7267');
    const border = getThemeColor('--border', '#d0ddd4');

    const orderMonths = new Map();
    appState.admin.orders.forEach(order => {
        const date = new Date(order.orderDate);
        if (Number.isNaN(date.getTime())) return;
        const label = date.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
        orderMonths.set(label, (orderMonths.get(label) || 0) + Number(order.totalPrice || 0));
    });

    const monthLabels = [...orderMonths.keys()];
    const monthValues = [...orderMonths.values()];
    const categoryMap = new Map();
    appState.admin.products.forEach(product => {
        const category = getCategoryFromName(product.name);
        categoryMap.set(category, (categoryMap.get(category) || 0) + 1);
    });

    const categoryEntries = [...categoryMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

    appState.admin.salesChart?.destroy();
    appState.admin.productsChart?.destroy();

    appState.admin.salesChart = new Chart(salesCanvas.getContext('2d'), {
        type: 'line',
        data: {
            labels: monthLabels.length ? monthLabels : ['No Data'],
            datasets: [{
                label: 'Revenue',
                data: monthValues.length ? monthValues : [0],
                borderColor: primary,
                backgroundColor: `${primary}24`,
                fill: true,
                tension: 0.35,
                borderWidth: 3,
                pointRadius: 4,
                pointBackgroundColor: '#ffffff',
                pointBorderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    ticks: {
                        color: textLight,
                        callback: value => formatCurrency(value)
                    },
                    grid: {
                        color: `${border}88`
                    }
                },
                x: {
                    ticks: {
                        color: textLight
                    },
                    grid: { display: false }
                }
            }
        }
    });

    appState.admin.productsChart = new Chart(productsCanvas.getContext('2d'), {
        type: 'doughnut',
        data: {
            labels: categoryEntries.length ? categoryEntries.map(entry => entry[0]) : ['No Data'],
            datasets: [{
                data: categoryEntries.length ? categoryEntries.map(entry => entry[1]) : [1],
                backgroundColor: [primary, primaryDark, secondarySoft, success, info],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: textLight
                    }
                }
            }
        }
    });
}

function openOrderModal(orderId) {
    const order = appState.admin.orders.find(item => Number(item.id) === Number(orderId));
    if (!order) return;

    document.getElementById('order-id-display').textContent = order.id;
    document.getElementById('order-details-content').innerHTML = `
        <div class="order-detail-card">
            <h4>Customer Information</h4>
            <p><strong>Name:</strong> ${escapeHtml(order.customerName)}</p>
            <p><strong>Phone:</strong> ${escapeHtml(order.phone)}</p>
            <p><strong>Address:</strong> ${escapeHtml(order.address)}</p>
        </div>
        <div class="order-detail-card">
            <h4>Order Summary</h4>
            <p><strong>Products:</strong> ${escapeHtml(order.productDetails)}</p>
            <p><strong>Total:</strong> ${formatCurrency(order.totalPrice)}</p>
            <p><strong>Status:</strong> <span class="status-badge status-${String(order.status || '').toLowerCase()}">${escapeHtml(order.status)}</span></p>
            <p><strong>Date:</strong> ${new Date(order.orderDate).toLocaleString('en-IN')}</p>
        </div>
    `;

    const completeBtn = document.getElementById('btn-complete-order');
    completeBtn.style.display = order.status === 'Completed' ? 'none' : 'inline-flex';
    completeBtn.onclick = () => updateOrderStatus(order.id, 'Completed');

    const deleteBtn = document.getElementById('btn-delete-order');
    deleteBtn.onclick = () => deleteOrder(order.id, true);

    openModal('order-modal');
    iconRefresh();
}

async function updateOrderStatus(id, status) {
    const confirmed = await confirmAction({
        title: 'Mark order as completed?',
        description: 'This updates the order status and refreshes the dashboard.',
        confirmLabel: 'Mark completed',
        tone: 'primary'
    });
    if (!confirmed) return;

    const button = document.getElementById('btn-complete-order');
    setLoadingButton(button, true, 'Updating...');

    try {
        const response = await fetch(`/admin/api/orders/${id}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });

        if (!response.ok) throw new Error('Status update failed');

        closeModal('order-modal');
        await loadOrders();
        await loadDashboardStats();
        showToast('Order status updated successfully.', 'success');
    } catch (error) {
        console.error(error);
        showToast('Failed to update order status.', 'error');
    } finally {
        setLoadingButton(button, false);
    }
}

async function deleteOrder(id, closeDetails = false) {
    const confirmed = await confirmAction({
        title: 'Delete order?',
        description: 'This order record will be permanently removed.',
        confirmLabel: 'Delete order'
    });
    if (!confirmed) return;

    try {
        const response = await fetch(`/admin/api/orders/${id}`, { method: 'DELETE' });
        if (!response.ok) throw new Error('Delete failed');

        if (closeDetails) closeModal('order-modal');
        await loadOrders();
        await loadDashboardStats();
        showToast('Order deleted successfully.', 'success');
    } catch (error) {
        console.error(error);
        showToast('Failed to delete order.', 'error');
    }
}

function exportOrders() {
    const orders = getFilteredOrders();
    if (!orders.length) {
        showToast('There are no orders to export.', 'error');
        return;
    }

    const rows = [
        ['Order ID', 'Customer', 'Phone', 'Product Details', 'Total Price', 'Status', 'Date']
    ];

    orders.forEach(order => {
        rows.push([
            order.id,
            order.customerName,
            order.phone,
            order.productDetails,
            order.totalPrice,
            order.status,
            new Date(order.orderDate).toLocaleDateString('en-IN')
        ]);
    });

    const csv = rows.map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sai_traders_orders.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast('Orders exported successfully.', 'success');
}

window.filterCategory = filterCategory;
window.handleSort = handleSort;
window.updateProductWeight = updateProductWeight;
window.setProductWeight = setProductWeight;
window.addToCart = addToCart;
window.updateQuantity = updateQuantity;
window.removeFromCart = removeFromCart;
window.hideCart = hideCart;
window.checkoutWhatsApp = checkoutWhatsApp;
window.buyNow = buyNow;
window.openProductModal = openProductModal;
window.deleteProduct = deleteProduct;
window.openOrderModal = openOrderModal;
window.deleteOrder = deleteOrder;
window.closeModal = closeModal;

bindModalControls();
document.addEventListener('DOMContentLoaded', () => {
    applyTheme(getSavedTheme());
    initStorefront();
    initAdminDashboard();
    updateCheckoutPaymentMode();
    iconRefresh();
});

