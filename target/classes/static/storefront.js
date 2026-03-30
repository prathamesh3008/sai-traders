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

    document.querySelectorAll('.nav-links a').forEach(link => {
        link.addEventListener('click', closeMenu);
    });

    document.addEventListener('click', event => {
        const navLinks = document.querySelector('.nav-links');
        const menuToggle = document.querySelector('.menu-toggle');
        if (!navLinks?.classList.contains('active')) return;
        if (navLinks.contains(event.target) || menuToggle?.contains(event.target)) return;
        closeMenu();
    });

    window.addEventListener('resize', () => {
        if (window.innerWidth > 920) {
            closeMenu();
        }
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
    const productsSection = document.querySelector('.products');
    const filtersSection = document.querySelector('.filters-section');

    hero?.style.setProperty('display', term ? 'none' : 'grid');
    badges?.style.setProperty('display', term ? 'none' : 'grid');
    productsSection?.classList.toggle('is-searching', Boolean(term));
    filtersSection?.classList.toggle('is-searching', Boolean(term));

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

function createCheckoutItem(selection, quantity = 1, cartKeyPrefix = 'checkout') {
    return {
        ...selection.product,
        cartKey: `${cartKeyPrefix}-${Number(selection.product.id)}-${selection.option.id}-${Date.now()}`,
        quantity,
        weightId: selection.option.id,
        weightLabel: selection.option.label,
        weightKg: selection.option.multiplier || 0,
        unitPrice: selection.option.isBulk ? 0 : selection.unitPrice
    };
}

function openCheckoutWithItems(items) {
    appState.store.checkoutItems = items;
    populateCheckoutSummary();
    resetCheckoutPaymentMode('Cash on Delivery');
    hideCart();
    openModal('checkout-modal');
}

function addToCart(productId) {
    const selection = getSelectedWeightSelection(productId);
    if (!selection) return;

    if (selection.option.isBulk) {
        openCheckoutWithItems([createCheckoutItem(selection, 1, 'bulk-order')]);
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
    const navLinks = document.querySelector('.nav-links');
    if (!navLinks) return;
    const shouldOpen = !navLinks.classList.contains('active');
    navLinks.classList.toggle('active', shouldOpen);
    document.body.classList.toggle('menu-open', shouldOpen);
}

function closeMenu() {
    document.querySelector('.nav-links')?.classList.remove('active');
    document.body.classList.remove('menu-open');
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

    openCheckoutWithItems(null);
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
            <img
                src="${escapeHtml(getProductImage(item.imageUrl))}"
                alt="${escapeHtml(item.name)}"
                class="checkout-summary-thumb"
                loading="lazy"
                onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}'"
            >
            <div class="checkout-summary-meta">
                <strong>${escapeHtml(item.name)}</strong>
                <span>${Number(item.quantity)} pack${Number(item.quantity) === 1 ? '' : 's'} • ${escapeHtml(item.weightLabel)}</span>
            </div>
            <strong class="checkout-summary-price">${formatCurrency(Number(item.unitPrice) * Number(item.quantity))}</strong>
        </div>
    `).join('');
}

function validateCheckoutForm() {
    ['checkout-name', 'checkout-phone', 'checkout-address'].forEach(clearCheckoutError);

    const customerName = document.getElementById('checkout-name').value.trim();
    const phone = document.getElementById('checkout-phone').value.trim();
    let valid = true;

    if (!customerName) {
        setCheckoutError('checkout-name', 'Full name is required.');
        valid = false;
    }

    if (!/^[6-9]\d{9}$/.test(phone)) {
        setCheckoutError('checkout-phone', 'Enter a valid 10-digit mobile number.');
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
    const payload = {
        customerName,
        phone,
        address,
        paymentMethod: paymentMode,
        items: checkoutItems.map(item => ({
            productId: Number(item.id),
            weightId: item.weightId || '1kg',
            quantity: Math.max(1, Number(item.quantity) || 1)
        }))
    };

    setLoadingButton(submitButton, true, 'Sending...');

    try {
        const response = await fetch('/api/orders/checkout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) throw new Error('Order creation failed');
        const result = await response.json();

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
        window.open(result.whatsappUrl, '_blank');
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

    openCheckoutWithItems([createCheckoutItem(selection, 1, 'buy-now')]);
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
