/**
 * Storefront page controller for index.html:
 * category filters, live search, sorting, product grid, quick-view modal, and add-to-cart.
 */
document.addEventListener('DOMContentLoaded', () => {
  const Store = window.KovaStore;
  const allProducts = Store.getProducts();

  const CATEGORY_META = [
    { name: 'All', icon: 'bi-grid' },
    { name: 'Audio & Tech', icon: 'bi-headphones' },
    { name: 'Home & Living', icon: 'bi-lamp' },
    { name: 'Everyday Carry', icon: 'bi-backpack' },
    { name: 'Apparel', icon: 'bi-bag-heart' }
  ];

  const state = {
    category: 'All',
    query: '',
    sort: 'featured',
    quickViewProductId: null
  };

  // DOM elements
  const categoryPillsEl = document.getElementById('categoryPills');
  const productGridEl = document.getElementById('productGrid');
  const resultsCountEl = document.getElementById('resultsCount');
  const activeFilterTagEl = document.getElementById('activeFilterTag');
  const sortSelectEl = document.getElementById('sortSelect');
  const searchInputEl = document.getElementById('searchInput');
  const searchClearEl = document.getElementById('searchClear');
  const searchFormEl = document.getElementById('searchForm');
  const emptyStateEl = document.getElementById('emptyState');
  const resetFiltersBtn = document.getElementById('resetFiltersBtn');
  const navCategoryLinks = document.querySelectorAll('[data-nav-category]');

  // Quick view modal elements
  const quickViewModalEl = document.getElementById('quickViewModal');
  const quickViewModal = quickViewModalEl && typeof bootstrap !== 'undefined'
    ? new bootstrap.Modal(quickViewModalEl)
    : null;
  const qvImage = document.getElementById('qvImage');
  const qvCategory = document.getElementById('qvCategory');
  const qvTitle = document.getElementById('qvTitle');
  const qvRating = document.getElementById('qvRating');
  const qvPrice = document.getElementById('qvPrice');
  const qvOriginalPrice = document.getElementById('qvOriginalPrice');
  const qvDesc = document.getElementById('qvDesc');
  const qvSpecs = document.getElementById('qvSpecs');
  const qvQty = document.getElementById('qvQty');
  const qvQtyMinus = document.getElementById('qvQtyMinus');
  const qvQtyPlus = document.getElementById('qvQtyPlus');
  const qvAddBtn = document.getElementById('qvAddBtn');

  // Read URL params on load (e.g. from cart.html search or category link)
  const params = new URLSearchParams(window.location.search);
  const paramCategory = params.get('category');
  const paramQuery = params.get('q');
  if (paramCategory && CATEGORY_META.some((c) => c.name === paramCategory)) {
    state.category = paramCategory;
  }
  if (paramQuery) {
    state.query = paramQuery.trim();
    if (searchInputEl) {
      searchInputEl.value = state.query;
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderCategories() {
    if (!categoryPillsEl) return;
    categoryPillsEl.innerHTML = CATEGORY_META.map((cat) => {
      const count = cat.name === 'All'
        ? allProducts.length
        : allProducts.filter((p) => p.category === cat.name).length;
      const isActive = state.category === cat.name;
      return `
        <button
          type="button"
          class="category-pill ${isActive ? 'active' : ''}"
          data-category="${escapeHtml(cat.name)}"
          aria-pressed="${isActive}"
        >
          <i class="bi ${cat.icon}"></i>
          <span>${escapeHtml(cat.name)}</span>
          <span class="pill-count">(${count})</span>
        </button>
      `;
    }).join('');

    navCategoryLinks.forEach((link) => {
      const target = link.getAttribute('data-nav-category');
      link.classList.toggle('active', target === state.category);
    });
  }

  function getFilteredProducts() {
    const q = state.query.toLowerCase();
    let list = allProducts.filter((p) => {
      const matchCat = state.category === 'All' || p.category === state.category;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });

    switch (state.sort) {
      case 'price-asc':
        list = [...list].sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        list = [...list].sort((a, b) => b.price - a.price);
        break;
      case 'rating-desc':
        list = [...list].sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
        break;
      default:
        break;
    }
    return list;
  }

  function updateSearchClearVisibility() {
    if (!searchClearEl) return;
    searchClearEl.classList.toggle('visible', Boolean(state.query));
  }

  function renderProducts() {
    if (!productGridEl) return;
    const items = getFilteredProducts();

    if (resultsCountEl) {
      resultsCountEl.textContent = `Showing ${items.length} ${items.length === 1 ? 'product' : 'products'}`;
    }

    if (activeFilterTagEl) {
      const parts = [];
      if (state.category !== 'All') parts.push(state.category);
      if (state.query) parts.push(`“${state.query}”`);
      activeFilterTagEl.textContent = parts.length ? `Filtered by ${parts.join(' · ')}` : 'All curated essentials';
    }

    updateSearchClearVisibility();

    if (items.length === 0) {
      productGridEl.innerHTML = '';
      if (emptyStateEl) emptyStateEl.classList.remove('d-none');
      return;
    }

    if (emptyStateEl) emptyStateEl.classList.add('d-none');

    productGridEl.innerHTML = items
      .map((product) => {
        const badgeClass =
          product.badgeType === 'sale'
            ? 'badge-sale'
            : product.badgeType === 'new'
              ? 'badge-new'
              : '';
        const badgeHtml = product.badge
          ? `<span class="product-badge ${badgeClass}">${escapeHtml(product.badge)}</span>`
          : '';
        const originalPriceHtml = product.originalPrice
          ? `<span class="product-original-price">${Store.formatMoney(product.originalPrice)}</span>`
          : '';

        return `
          <div class="col">
            <article class="product-card" data-product-id="${escapeHtml(product.id)}">
              <div class="product-media" data-quick-view="${escapeHtml(product.id)}" tabindex="0" role="button" aria-label="View details for ${escapeHtml(product.name)}">
                ${badgeHtml}
                <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy" />
                <button type="button" class="quick-view-btn" data-quick-view="${escapeHtml(product.id)}">
                  <i class="bi bi-eye me-1"></i>Quick View
                </button>
              </div>
              <div class="product-body">
                <span class="product-category">${escapeHtml(product.category)}</span>
                <h3 class="product-title" data-quick-view="${escapeHtml(product.id)}">${escapeHtml(product.name)}</h3>
                <div class="product-rating">
                  ${Store.renderStars(product.rating)}
                  <span class="ms-1 fw-semibold text-dark">${product.rating.toFixed(1)}</span>
                  <span>(${product.reviews})</span>
                </div>
                <div class="product-price-row">
                  <span class="product-price">${Store.formatMoney(product.price)}</span>
                  ${originalPriceHtml}
                </div>
                <button type="button" class="btn-add-cart" data-add-cart="${escapeHtml(product.id)}">
                  <i class="bi bi-bag-plus"></i>
                  <span>Add to Cart</span>
                </button>
              </div>
            </article>
          </div>
        `;
      })
      .join('');
  }

  function flashButtonAdded(btn) {
    if (!btn) return;
    const originalHtml = btn.innerHTML;
    btn.classList.add('added');
    btn.innerHTML = '<i class="bi bi-check2"></i><span>Added to Cart</span>';
    btn.disabled = true;
    setTimeout(() => {
      btn.classList.remove('added');
      btn.innerHTML = originalHtml;
      btn.disabled = false;
    }, 1100);
  }

  function openQuickView(productId) {
    const product = Store.findProduct(productId);
    if (!product || !quickViewModal) return;
    state.quickViewProductId = product.id;

    if (qvImage) {
      qvImage.src = product.image;
      qvImage.alt = product.name;
    }
    if (qvCategory) qvCategory.textContent = product.category;
    if (qvTitle) qvTitle.textContent = product.name;
    if (qvRating) {
      qvRating.innerHTML = `${Store.renderStars(product.rating)} <span class="ms-1 fw-semibold text-dark">${product.rating.toFixed(1)}</span> <span class="text-muted">(${product.reviews} reviews)</span>`;
    }
    if (qvPrice) qvPrice.textContent = Store.formatMoney(product.price);
    if (qvOriginalPrice) {
      qvOriginalPrice.textContent = product.originalPrice ? Store.formatMoney(product.originalPrice) : '';
      qvOriginalPrice.classList.toggle('d-none', !product.originalPrice);
    }
    if (qvDesc) qvDesc.textContent = product.description;
    if (qvSpecs) {
      qvSpecs.innerHTML = (product.specs || [])
        .map((s) => `<li><i class="bi bi-check2-circle text-success me-2"></i>${escapeHtml(s)}</li>`)
        .join('');
    }
    if (qvQty) qvQty.textContent = '1';

    quickViewModal.show();
  }

  // Event listeners
  if (categoryPillsEl) {
    categoryPillsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-category]');
      if (!btn) return;
      state.category = btn.getAttribute('data-category');
      renderCategories();
      renderProducts();
    });
  }

  navCategoryLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      state.category = link.getAttribute('data-nav-category') || 'All';
      renderCategories();
      renderProducts();
      const catalogEl = document.getElementById('catalog');
      if (catalogEl) catalogEl.scrollIntoView({ behavior: 'smooth' });
    });
  });

  document.querySelectorAll('[data-footer-category]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      state.category = link.getAttribute('data-footer-category') || 'All';
      renderCategories();
      renderProducts();
      const catalogEl = document.getElementById('catalog');
      if (catalogEl) catalogEl.scrollIntoView({ behavior: 'smooth' });
    });
  });

  if (searchInputEl) {
    searchInputEl.addEventListener('input', (e) => {
      state.query = e.target.value.trim();
      renderProducts();
    });
  }

  if (searchFormEl) {
    searchFormEl.addEventListener('submit', (e) => {
      e.preventDefault();
      const catalogEl = document.getElementById('catalog');
      if (catalogEl) catalogEl.scrollIntoView({ behavior: 'smooth' });
    });
  }

  if (searchClearEl && searchInputEl) {
    searchClearEl.addEventListener('click', () => {
      searchInputEl.value = '';
      state.query = '';
      renderProducts();
      searchInputEl.focus();
    });
  }

  if (sortSelectEl) {
    sortSelectEl.addEventListener('change', (e) => {
      state.sort = e.target.value;
      renderProducts();
    });
  }

  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener('click', () => {
      state.category = 'All';
      state.query = '';
      state.sort = 'featured';
      if (searchInputEl) searchInputEl.value = '';
      if (sortSelectEl) sortSelectEl.value = 'featured';
      renderCategories();
      renderProducts();
    });
  }

  if (productGridEl) {
    productGridEl.addEventListener('click', (e) => {
      const addBtn = e.target.closest('[data-add-cart]');
      if (addBtn) {
        const id = addBtn.getAttribute('data-add-cart');
        const product = Store.addToCart(id, 1);
        if (product) {
          flashButtonAdded(addBtn);
          Store.showToast(`Added "${product.name}" to your cart.`);
        }
        return;
      }

      const qvTrigger = e.target.closest('[data-quick-view]');
      if (qvTrigger) {
        openQuickView(qvTrigger.getAttribute('data-quick-view'));
      }
    });
  }

  if (qvQtyMinus && qvQty) {
    qvQtyMinus.addEventListener('click', () => {
      const current = parseInt(qvQty.textContent, 10) || 1;
      qvQty.textContent = String(Math.max(1, current - 1));
    });
  }

  if (qvQtyPlus && qvQty) {
    qvQtyPlus.addEventListener('click', () => {
      const current = parseInt(qvQty.textContent, 10) || 1;
      qvQty.textContent = String(Math.min(20, current + 1));
    });
  }

  if (qvAddBtn) {
    qvAddBtn.addEventListener('click', () => {
      if (!state.quickViewProductId) return;
      const qty = parseInt(qvQty ? qvQty.textContent : '1', 10) || 1;
      const product = Store.addToCart(state.quickViewProductId, qty);
      if (product) {
        if (quickViewModal) quickViewModal.hide();
        Store.showToast(`Added ${qty} × "${product.name}" to your cart.`);
      }
    });
  }

  const newsletterForm = document.getElementById('newsletterForm');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = newsletterForm.querySelector('input[type="email"]');
      if (input && input.value.trim()) {
        Store.showToast('Subscribed! Use code WELCOME15 for 15% off.', true);
        input.value = '';
      }
    });
  }

  renderCategories();
  renderProducts();
});
