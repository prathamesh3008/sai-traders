let allProducts = [];
let filteredProducts = [];
let cart = JSON.parse(localStorage.getItem('sai_traders_cart')) || [];
let currentCategory = 'all';

// Skeleton Loader
function showSkeletons() {
    const grid = document.getElementById('product-grid');
    grid.innerHTML = Array(8).fill(0).map(() => `
        <div class="skeleton-card">
            <div class="skeleton-img"></div>
            <div class="skeleton-text" style="width: 80%"></div>
            <div class="skeleton-text" style="width: 40%"></div>
            <div class="skeleton-text" style="width: 60%"></div>
        </div>
    `).join('');
}

// Fetch products from API
async function fetchProducts() {
    showSkeletons();
    try {
        await new Promise(resolve => setTimeout(resolve, 600));
        const response = await fetch('/api/products');
        if (!response.ok) throw new Error('Failed to fetch');
        allProducts = await response.json();
        filteredProducts = [...allProducts];
        renderProducts(filteredProducts);
    } catch (error) {
        console.error('Error fetching products:', error);
        allProducts = [
            { id: 1, name: 'Premium Jumbo Cashews', price: 840, stock: 100, imageUrl: 'https://images.unsplash.com/photo-1553181239-260389a05842?w=500&q=80', isBestSeller: true },
            { id: 2, name: 'California Shelled Almonds', price: 880, stock: 150, imageUrl: 'https://images.unsplash.com/photo-1508061461508-cb18c242f556?w=500&q=80', isBestSeller: true },
            { id: 3, name: 'Afghan Golden Kishmish', price: 480, stock: 200, imageUrl: 'https://images.unsplash.com/photo-1623428187969-5da2dcea5ebf?w=500&q=80' },
            { id: 4, name: 'Premium Black Raisins', price: 500, stock: 20, imageUrl: 'https://images.unsplash.com/photo-1623428187969-5da2dcea5ebf?w=500&q=80' },
            { id: 5, name: 'Turkish Dried Anjeer', price: 1120, stock: 0, imageUrl: 'https://images.unsplash.com/photo-1623428187969-5da2dcea5ebf?w=500&q=80' },
            { id: 6, name: 'Chilean Walnut Kernels', price: 1280, stock: 80, imageUrl: 'https://images.unsplash.com/photo-1553181239-260389a05842?w=500&q=80' },
            { id: 7, name: 'Roasted Salted Pistachios', price: 1200, stock: 100, imageUrl: 'https://images.unsplash.com/photo-1623428187969-5da2dcea5ebf?w=500&q=80' },
            { id: 8, name: 'Iranian Green Pistachios', price: 2200, stock: 60, imageUrl: 'https://images.unsplash.com/photo-1623428187969-5da2dcea5ebf?w=500&q=80' }
        ];
        filteredProducts = [...allProducts];
        renderProducts(filteredProducts);
    }
    updateCartUI();
}

// Render product cards
function renderProducts(products) {
    const productGrid = document.getElementById('product-grid');
    
    if (products.length === 0) {
        productGrid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 50px; color: var(--text-light);">
                <i data-lucide="search-x" style="width: 50px; height: 50px; margin-bottom: 15px;"></i>
                <h3>No products found matching your search.</h3>
                <p>Try different keywords or filters.</p>
            </div>
        `;
        lucide.createIcons();
        return;
    }

    productGrid.innerHTML = products.map((product, index) => {
        // Stock Badges
        let badge = '';
        if (product.isBestSeller) badge = '<span class="badge-label badge-best">Best Seller</span>';
        else if (product.stock === 0) badge = '<span class="badge-label badge-stock">Out of Stock</span>';
        else if (product.stock < 30) badge = '<span class="badge-label badge-limited">Limited Stock</span>';

        return `
            <div class="product-card" data-aos="fade-up" data-aos-delay="${(index % 4) * 50}">
                ${badge}
                <div class="product-image-container">
                    <img src="${product.imageUrl}" alt="${product.name}" class="product-image" loading="lazy">
                </div>
                <div class="product-info">
                    <h3 class="product-name">${product.name}</h3>
                    <div class="product-rating">
                        ${Array(5).fill(0).map((_, i) => `<i data-lucide="star" style="width:14px; fill: ${i < 4 ? '#f1c40f' : 'none'};"></i>`).join('')}
                        <span style="color:var(--text-light); font-size:0.8rem; margin-left:5px;">(4.9)</span>
                    </div>
                    <p class="product-price">₹${product.price} <span>/ kg</span></p>
                </div>
                <div class="card-actions">
                    <button onclick="addToCart(${product.id})" class="btn btn-cart" ${product.stock <= 0 ? 'disabled' : ''}>
                        <i data-lucide="shopping-cart" style="width:16px;"></i> Add
                    </button>
                    <button onclick="buyNow(${product.id})" class="btn btn-buy" ${product.stock <= 0 ? 'disabled' : ''}>
                        Buy Now
                    </button>
                </div>
            </div>
        `;
    }).join('');
    lucide.createIcons();
}

// Cart Logic
function addToCart(productId) {
    const product = allProducts.find(p => p.id === productId);
    if (!product) return;

    const existingItem = cart.find(item => item.id === productId);
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }

    saveCart();
    updateCartUI();
    showCart();
}

function updateQuantity(productId, delta) {
    const item = cart.find(item => item.id === productId);
    if (item) {
        item.quantity += delta;
        if (item.quantity <= 0) {
            cart = cart.filter(i => i.id !== productId);
        }
        saveCart();
        updateCartUI();
    }
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    saveCart();
    updateCartUI();
}

function saveCart() {
    localStorage.setItem('sai_traders_cart', JSON.stringify(cart));
}

function updateCartUI() {
    const cartCount = document.getElementById('cart-count');
    const cartContainer = document.getElementById('cart-items-container');
    const cartTotal = document.getElementById('cart-total-price');

    let total = 0;
    let count = 0;

    if (cart.length === 0) {
        cartContainer.innerHTML = `
            <div class="empty-cart">
                <i data-lucide="shopping-bag"></i>
                <p>Your cart is empty</p>
                <button onclick="hideCart()" class="btn btn-buy" style="margin-top: 15px; padding: 8px 20px;">Shop Now</button>
            </div>
        `;
    } else {
        cartContainer.innerHTML = cart.map(item => {
            total += item.price * item.quantity;
            count += item.quantity;
            return `
                <div class="cart-item">
                    <img src="${item.imageUrl}" alt="${item.name}" class="cart-item-img">
                    <div class="cart-item-info">
                        <h4>${item.name}</h4>
                        <div class="cart-item-qty">
                            <button class="qty-btn" onclick="updateQuantity(${item.id}, -1)">-</button>
                            <span>${item.quantity}</span>
                            <button class="qty-btn" onclick="updateQuantity(${item.id}, 1)">+</button>
                            <span class="cart-item-price" style="margin-left: auto;">₹${item.price * item.quantity}</span>
                        </div>
                    </div>
                    <button onclick="removeFromCart(${item.id})" style="background:none; border:none; color:var(--danger); cursor:pointer; padding: 5px;">
                        <i data-lucide="trash-2" style="width:18px;"></i>
                    </button>
                </div>
            `;
        }).join('');
    }

    cartCount.innerText = count;
    cartTotal.innerText = `₹${total}`;
    lucide.createIcons();
}

// Search & Filtering
async function handleSearch(query) {
    const term = query.toLowerCase().trim();
    const hero = document.querySelector('.hero');
    const filters = document.querySelector('.filters-section');
    const trustBadges = document.querySelector('.trust-badges');

    if (term.length > 0) {
        // Hide Hero and other sections during search
        if (hero) hero.style.display = 'none';
        if (trustBadges) trustBadges.style.display = 'none';
        
        try {
            const response = await fetch(`/api/products/search?keyword=${encodeURIComponent(term)}`);
            if (response.ok) {
                filteredProducts = await response.json();
                renderProducts(filteredProducts);
            }
        } catch (error) {
            // Local fallback filtering if API fails
            filteredProducts = allProducts.filter(p => p.name.toLowerCase().includes(term));
            renderProducts(filteredProducts);
        }
    } else {
        // Restore Hero and other sections when search is cleared
        if (hero) hero.style.display = 'flex';
        if (trustBadges) trustBadges.style.display = 'flex';
        
        filteredProducts = [...allProducts];
        renderProducts(filteredProducts);
    }
}

function filterCategory(category, element) {
    currentCategory = category;
    
    // Update active UI
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    element.classList.add('active');

    if (category === 'all') {
        filteredProducts = [...allProducts];
    } else {
        filteredProducts = allProducts.filter(p => p.name.includes(category));
    }
    renderProducts(filteredProducts);
}

function handleSort(criteria) {
    const products = [...filteredProducts];
    if (criteria === 'low') products.sort((a, b) => a.price - b.price);
    else if (criteria === 'high') products.sort((a, b) => b.price - a.price);
    renderProducts(products);
}

// WhatsApp Integration
async function checkoutWhatsApp() {
    if (cart.length === 0) return;

    const customerName = prompt("Please enter your name:");
    const phone = prompt("Please enter your phone number:");
    const address = prompt("Please enter your delivery address:");

    if (!customerName || !phone || !address) {
        alert("All details are required to place an order.");
        return;
    }

    let productDetails = cart.map(item => `${item.name} (${item.quantity} kg)`).join(", ");
    let totalQuantity = cart.reduce((sum, item) => sum + item.quantity, 0);
    let totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    const orderData = {
        customerName: customerName,
        phone: phone,
        address: address,
        productDetails: productDetails,
        totalQuantity: totalQuantity,
        totalPrice: totalPrice,
        paymentMethod: "Cash on Delivery",
        status: "Pending"
    };

    try {
        const response = await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderData)
        });

        if (response.ok) {
            let message = `*Order from Sai Traders Website*\n\n`;
            message += `*Customer:* ${customerName}\n`;
            message += `*Phone:* ${phone}\n`;
            message += `*Address:* ${address}\n\n`;
            
            cart.forEach(item => {
                message += `✅ *${item.name}*\n   Qty: ${item.quantity} kg | Price: ₹${item.price * item.quantity}\n`;
            });

            message += `\n*Grand Total: ₹${totalPrice}*\n\nPlease confirm my order.`;
            
            localStorage.removeItem('sai_traders_cart');
            cart = [];
            updateCartUI();
            hideCart();
            
            window.open(`https://wa.me/919637324010?text=${encodeURIComponent(message)}`, '_blank');
        }
    } catch (error) {
        console.error('Error placing order:', error);
        alert("Failed to place order. Please try again.");
    }
}

function buyNow(productId) {
    const product = allProducts.find(p => p.id === productId);
    if (!product) return;

    const message = `*Quick Order: Sai Traders*\n\nI want to buy:\n✅ *${product.name}*\nQty: 1 kg\nPrice: ₹${product.price}\n\nPlease confirm availability.`;
    window.open(`https://wa.me/919637324010?text=${encodeURIComponent(message)}`, '_blank');
}

// Sidebar Controls
function showCart() {
    document.getElementById('cart-sidebar').classList.add('active');
    document.getElementById('cart-overlay').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function hideCart() {
    document.getElementById('cart-sidebar').classList.remove('active');
    document.getElementById('cart-overlay').classList.remove('active');
    document.body.style.overflow = 'auto';
}

// Navbar Effects
window.addEventListener('scroll', () => {
    const nav = document.querySelector('.navbar');
    if (window.scrollY > 50) nav.classList.add('sticky');
    else nav.classList.remove('sticky');
});

// Mobile Menu
function toggleMenu() {
    document.querySelector('.nav-links').classList.toggle('active');
}

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    fetchProducts();
    
    document.getElementById('search-bar').addEventListener('input', (e) => handleSearch(e.target.value));
    document.getElementById('cart-toggle').addEventListener('click', showCart);
    document.getElementById('cart-close').addEventListener('click', hideCart);
    document.getElementById('cart-overlay').addEventListener('click', hideCart);
    document.querySelector('.menu-toggle').addEventListener('click', toggleMenu);
});

// ==========================================
// ADMIN DASHBOARD LOGIC
// ==========================================

function showSection(sectionId, element) {
    // Hide all sections
    document.querySelectorAll('.dashboard-section').forEach(s => s.style.display = 'none');
    // Show target section
    const target = document.getElementById(`section-${sectionId}`);
    if (target) {
        target.style.display = 'block';
        if (sectionId === 'overview') {
            loadDashboardStats();
            initCharts();
        }
    }
    
    // Update sidebar active state
    document.querySelectorAll('.sidebar-menu a').forEach(a => a.classList.remove('active'));
    if (element) {
        element.classList.add('active');
    } else {
        // Find link by sectionId if element is not provided (e.g., initial load)
        const links = document.querySelectorAll('.sidebar-menu a');
        links.forEach(link => {
            if (link.getAttribute('onclick')?.includes(sectionId)) {
                link.classList.add('active');
            }
        });
    }
    
    // Update header title
    const titles = { 'overview': 'Dashboard Overview', 'products': 'Inventory Management', 'orders': 'Recent Orders' };
    const titleEl = document.getElementById('section-title');
    if (titleEl) titleEl.innerText = titles[sectionId] || 'Admin Dashboard';
}

async function loadDashboardStats() {
    try {
        const response = await fetch('/admin/api/stats');
        if (response.ok) {
            const stats = await response.json();
            document.getElementById('stat-total-products').innerText = stats.totalProducts;
            document.getElementById('stat-total-orders').innerText = stats.totalOrders;
            document.getElementById('stat-total-revenue').innerText = `₹${stats.totalRevenue.toLocaleString()}`;
            document.getElementById('stat-low-stock').innerText = stats.lowStockCount;
        }
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

let salesChart, productsChart;

function initCharts() {
    const ctxSales = document.getElementById('salesChart').getContext('2d');
    const ctxProducts = document.getElementById('productsChart').getContext('2d');

    if (salesChart) salesChart.destroy();
    if (productsChart) productsChart.destroy();

    salesChart = new Chart(ctxSales, {
        type: 'line',
        data: {
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
            datasets: [{
                label: 'Sales (₹)',
                data: [12000, 19000, 15000, 25000, 22000, 30000],
                borderColor: '#d4af37',
                tension: 0.4,
                fill: true,
                backgroundColor: 'rgba(212, 175, 55, 0.1)'
            }]
        },
        options: { responsive: true, plugins: { legend: { display: false } } }
    });

    productsChart = new Chart(ctxProducts, {
        type: 'doughnut',
        data: {
            labels: ['Cashew', 'Almond', 'Pistachio', 'Walnut'],
            datasets: [{
                data: [30, 25, 20, 25],
                backgroundColor: ['#d4af37', '#b8860b', '#1a1a1a', '#666666']
            }]
        },
        options: { responsive: true }
    });
}

// Admin Product Management
async function loadAdminProducts() {
    const tbody = document.getElementById('admin-product-list');
    if (!tbody) return;

    // Loading state
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:50px;"><div class="skeleton-text" style="width:50%; margin:auto;"></div></td></tr>`;

    try {
        const response = await fetch('/api/products');
        const products = await response.json();
        allProducts = products; 
        
        if (products.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:50px; color:var(--text-light);"><i data-lucide="package-search" style="width:40px; height:40px; display:block; margin:0 auto 10px;"></i>No products found. Add your first product!</td></tr>';
            lucide.createIcons();
            return;
        }
        
        tbody.innerHTML = products.map(p => `
            <tr>
                <td>
                    <div style="display:flex; align-items:center; gap:12px;">
                        <img src="${p.imageUrl}" width="45" height="45" style="border-radius:8px; object-fit:cover; border:1px solid #eee;">
                        <span style="font-weight:600; color:var(--secondary);">${p.name}</span>
                    </div>
                </td>
                <td style="font-weight:600; color:var(--primary-dark);">₹${p.price}</td>
                <td style="font-weight:500;">${p.stock} kg</td>
                <td>
                    <span class="badge ${p.stock <= 0 ? 'badge-cancelled' : (p.stock < 50 ? 'badge-pending' : 'badge-completed')}">
                        ${p.stock <= 0 ? 'Out of Stock' : (p.stock < 50 ? 'Low Stock' : 'Healthy')}
                    </span>
                </td>
                <td>
                    <div class="actions">
                        <button class="btn-sm btn-edit" onclick="openProductModal('edit', ${p.id})" title="Edit Product"><i data-lucide="edit-3" style="width:14px;"></i> Edit</button>
                        <button class="btn-sm btn-delete" onclick="deleteProduct(${p.id})" title="Delete Product"><i data-lucide="trash-2" style="width:14px;"></i> Delete</button>
                    </div>
                </td>
            </tr>
        `).join('');
        lucide.createIcons();
    } catch (error) {
        console.error('Error loading admin products:', error);
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:50px; color:var(--danger);">Failed to load products. Please check your connection.</td></tr>';
    }
}

function openProductModal(mode, productId = null) {
    const modal = document.getElementById('product-modal');
    const form = document.getElementById('product-form');
    const title = document.getElementById('product-modal-title');
    
    form.reset();
    document.getElementById('p-id').value = '';
    
    if (mode === 'edit' && productId) {
        title.innerText = 'Edit Product';
        const product = allProducts.find(p => p.id == productId);
        if (product) {
            document.getElementById('p-id').value = product.id;
            document.getElementById('p-name').value = product.name;
            document.getElementById('p-price').value = product.price;
            document.getElementById('p-stock').value = product.stock;
            document.getElementById('p-image').value = product.imageUrl;
        }
    } else {
        title.innerText = 'Add New Product';
    }
    
    modal.style.display = 'block';
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

document.getElementById('product-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('p-id').value;
    const product = {
        name: document.getElementById('p-name').value,
        price: parseFloat(document.getElementById('p-price').value),
        stock: parseFloat(document.getElementById('p-stock').value),
        imageUrl: document.getElementById('p-image').value
    };

    const method = id ? 'PUT' : 'POST';
    const url = id ? `/api/products/${id}` : '/api/products';

    try {
        const response = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(product)
        });
        if (response.ok) {
            alert('Product saved successfully!');
            closeModal('product-modal');
            await loadAdminProducts(); // Wait for reload
            await fetchProducts();      // Update main site list too if needed
            loadDashboardStats();
        }
    } catch (error) {
        console.error('Error saving product:', error);
    }
});

async function deleteProduct(id) {
    if (!confirm('Are you sure you want to delete this product?')) return;
    try {
        const response = await fetch(`/api/products/${id}`, { method: 'DELETE' });
        if (response.ok) {
            alert('Product deleted successfully!');
            loadAdminProducts();
            loadDashboardStats();
        }
    } catch (error) {
        console.error('Error deleting product:', error);
    }
}

// Order Management
async function loadOrders(query = '') {
    const tbody = document.getElementById('admin-order-list');
    if (!tbody) return;

    // Loading state
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:50px;"><div class="skeleton-text" style="width:50%; margin:auto;"></div></td></tr>';

    try {
        const response = await fetch(`/admin/api/orders${query ? `?query=${query}` : ''}`);
        const orders = await response.json();

        if (orders.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align:center; padding:50px; color:var(--text-light);">
                        <i data-lucide="shopping-bag" style="width:40px; height:40px; display:block; margin:0 auto 10px; opacity:0.5;"></i>
                        No orders found.
                    </td>
                </tr>
            `;
            lucide.createIcons();
            return;
        }

        tbody.innerHTML = orders.map(o => `
            <tr>
                <td><span style="font-weight:700; color:var(--primary-dark);">#${o.id}</span></td>
                <td>
                    <div style="font-weight:600; color:var(--secondary);">${o.customerName}</div>
                    <div style="font-size:0.8rem; color:var(--text-light);"><i data-lucide="phone" style="width:10px; height:10px; display:inline-block;"></i> ${o.phone}</div>
                </td>
                <td>
                    <div style="max-width:200px; font-size:0.85rem; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:var(--text-dark);" title="${o.productDetails}">
                        ${o.productDetails}
                    </div>
                </td>
                <td style="font-weight:700;">₹${o.totalPrice.toLocaleString()}</td>
                <td>
                    <span class="badge badge-${o.status.toLowerCase()}">${o.status}</span>
                </td>
                <td style="color:var(--text-light); font-size:0.9rem;">${new Date(o.orderDate).toLocaleDateString()}</td>
                <td>
                    <div class="actions">
                        <button class="btn-sm btn-edit" onclick="openOrderModal(${o.id})" title="View Details"><i data-lucide="eye" style="width:14px;"></i> View</button>
                        <button class="btn-sm btn-delete" onclick="deleteOrder(${o.id})" title="Delete Order"><i data-lucide="trash-2" style="width:14px;"></i> Delete</button>
                    </div>
                </td>
            </tr>
        `).join('');
        lucide.createIcons();
    } catch (error) {
        console.error('Error loading orders:', error);
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:50px; color:var(--danger);">Failed to load orders.</td></tr>';
    }
}

function searchOrders() {
    const query = document.getElementById('order-search').value;
    loadOrders(query);
}

async function openOrderModal(orderId) {
    try {
        const response = await fetch(`/admin/api/orders`);
        const orders = await response.json();
        const order = orders.find(o => o.id === orderId);
        if (!order) return;

        document.getElementById('order-id-display').innerText = order.id;
        const detailsContainer = document.getElementById('order-details-content');
        
        detailsContainer.innerHTML = `
            <div>
                <h4>Customer Information</h4>
                <p><strong>Name:</strong> ${order.customerName}</p>
                <p><strong>Phone:</strong> ${order.phone}</p>
                <p><strong>Address:</strong> ${order.address}</p>
            </div>
            <div>
                <h4>Order Summary</h4>
                <p><strong>Products:</strong> ${order.productDetails}</p>
                <p><strong>Total:</strong> ₹${order.totalPrice.toLocaleString()}</p>
                <p><strong>Status:</strong> <span class="badge badge-${order.status.toLowerCase()}">${order.status}</span></p>
            </div>
        `;

        const completeBtn = document.getElementById('btn-complete-order');
        completeBtn.onclick = () => updateOrderStatus(order.id, 'Completed');
        completeBtn.style.display = order.status === 'Completed' ? 'none' : 'block';

        document.getElementById('btn-delete-order').onclick = () => {
            deleteOrder(order.id);
            closeModal('order-modal');
        };

        document.getElementById('order-modal').style.display = 'block';
    } catch (error) {
        console.error('Error loading order details:', error);
    }
}

async function updateOrderStatus(id, status) {
    try {
        const response = await fetch(`/admin/api/orders/${id}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: status })
        });
        if (response.ok) {
            alert('Order status updated successfully!');
            closeModal('order-modal');
            loadOrders();
            loadDashboardStats();
        }
    } catch (error) {
        console.error('Error updating order status:', error);
    }
}

async function deleteOrder(id) {
    if (!confirm('Are you sure you want to delete this order?')) return;
    try {
        const response = await fetch(`/admin/api/orders/${id}`, { method: 'DELETE' });
        if (response.ok) {
            alert('Order deleted successfully!');
            loadOrders();
            loadDashboardStats();
        }
    } catch (error) {
        console.error('Error deleting order:', error);
    }
}

function exportOrders() {
    // Basic CSV export logic
    const rows = [
        ["Order ID", "Customer", "Phone", "Total Price", "Status", "Date"]
    ];
    
    document.querySelectorAll('#admin-order-list tr').forEach(tr => {
        const cols = tr.querySelectorAll('td');
        const row = Array.from(cols).slice(0, 5).map(td => td.innerText.replace(/₹|,/g, '').trim());
        rows.push(row);
    });

    let csvContent = "data:text/csv;charset=utf-8," + rows.map(e => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "sai_traders_orders.csv");
    document.body.appendChild(link);
    link.click();
}
