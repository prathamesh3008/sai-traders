function initAdminDashboard() {
    if (!document.body.classList.contains('admin-layout')) return;

    bindAdminEvents();
    hydrateAdminDashboard(window.__ADMIN_BOOTSTRAP__);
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

function renderDashboardStats(stats = {}) {
    document.getElementById('stat-total-products').textContent = Number(stats.totalProducts || 0);
    document.getElementById('stat-total-orders').textContent = Number(stats.totalOrders || 0);
    document.getElementById('stat-total-revenue').textContent = formatCurrency(stats.totalRevenue || 0);
    document.getElementById('stat-low-stock').textContent = Number(stats.lowStockCount || 0);
}

function hydrateAdminDashboard(payload = {}) {
    appState.admin.products = Array.isArray(payload.products) ? payload.products : [];
    appState.admin.orders = Array.isArray(payload.orders) ? payload.orders : [];
    appState.store.allProducts = appState.admin.products;
    renderDashboardStats(payload.stats || {});
    renderAdminProducts();
    renderOrders();
    renderOverviewInsights();
    renderCharts();
}

async function refreshAdminData() {
    renderTableLoading('admin-product-list', 5);
    renderTableLoading('admin-order-list', 7);

    try {
        const response = await fetch('/admin/api/bootstrap');
        if (!response.ok) throw new Error('Failed to fetch admin dashboard data');
        hydrateAdminDashboard(await response.json());
    } catch (error) {
        console.error(error);
        showToast('Unable to load admin dashboard data.', 'error');
        document.getElementById('admin-product-list').innerHTML = createErrorState('Failed to load products.', 5);
        document.getElementById('admin-order-list').innerHTML = createErrorState('Failed to load orders.', 7);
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
        await refreshAdminData();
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

        await refreshAdminData();
        showToast('Product deleted successfully.', 'success');
    } catch (error) {
        console.error(error);
        showToast('Failed to delete product.', 'error');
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
        await refreshAdminData();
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
        await refreshAdminData();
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


window.openProductModal = openProductModal;
window.deleteProduct = deleteProduct;
window.openOrderModal = openOrderModal;
window.deleteOrder = deleteOrder;
