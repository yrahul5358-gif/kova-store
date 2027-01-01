/**
 * Shared cart, currency formatting, badge, and toast utilities for KOVA.
 */
window.KovaStore = (() => {
  const CART_KEY = 'kova_cart_v1';
  const PROMO_KEY = 'kova_promo_v1';
  const FREE_SHIPPING_THRESHOLD = 75;

  const PROMO_CODES = {
    KOVA10: { rate: 0.10, label: '10% off (KOVA10)' },
    WELCOME15: { rate: 0.15, label: '15% off (WELCOME15)' }
  };

  function getProducts() {
    return Array.isArray(window.KOVA_PRODUCTS) ? window.KOVA_PRODUCTS : [];
  }

  function findProduct(productId) {
    return getProducts().find((p) => p.id === productId) || null;
  }

  function getCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (item) => item && typeof item.id === 'string' && Number(item.qty) > 0 && findProduct(item.id)
      );
    } catch {
      return [];
    }
  }

  function saveCart(cart) {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors in private browsing
    }
    updateCartBadges(true);
  }

  function getCartCount() {
    return getCart().reduce((sum, item) => sum + Number(item.qty), 0);
  }

  function addToCart(productId, quantity = 1) {
    const product = findProduct(productId);
    if (!product) return false;
    const qtyToAdd = Math.max(1, parseInt(quantity, 10) || 1);
    const cart = getCart();
    const existing = cart.find((item) => item.id === productId);
    if (existing) {
      existing.qty += qtyToAdd;
    } else {
      cart.push({ id: productId, qty: qtyToAdd });
    }
    saveCart(cart);
    return product;
  }

  function setItemQty(productId, qty) {
    const nextQty = parseInt(qty, 10) || 0;
    let cart = getCart();
    if (nextQty <= 0) {
      cart = cart.filter((item) => item.id !== productId);
    } else {
      const existing = cart.find((item) => item.id === productId);
      if (existing) {
        existing.qty = Math.min(99, nextQty);
      }
    }
    saveCart(cart);
    return cart;
  }

  function removeItem(productId) {
    const cart = getCart().filter((item) => item.id !== productId);
    saveCart(cart);
    return cart;
  }

  function clearCart() {
    saveCart([]);
    clearPromo();
  }

  function getPromoCode() {
    try {
      const code = (localStorage.getItem(PROMO_KEY) || '').toUpperCase();
      return PROMO_CODES[code] ? code : '';
    } catch {
      return '';
    }
  }

  function applyPromoCode(code) {
    const normalized = String(code || '').trim().toUpperCase();
    if (!PROMO_CODES[normalized]) {
      return { valid: false, message: 'Invalid code. Try KOVA10 or WELCOME15.' };
    }
    try {
      localStorage.setItem(PROMO_KEY, normalized);
    } catch {
      // Ignore
    }
    return { valid: true, code: normalized, ...PROMO_CODES[normalized] };
  }

  function clearPromo() {
    try {
      localStorage.removeItem(PROMO_KEY);
    } catch {
      // Ignore
    }
  }

  function getPromoInfo(code) {
    return PROMO_CODES[code] || null;
  }

  function formatMoney(amount) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(Number(amount) || 0);
  }

  function updateCartBadges(animate = false) {
    const count = getCartCount();
    document.querySelectorAll('[data-cart-badge]').forEach((el) => {
      el.textContent = String(count);
      if (animate) {
        el.classList.remove('pop');
        void el.offsetWidth;
        el.classList.add('pop');
      }
    });
  }

  function showToast(message, showCartLink = true) {
    const toastEl = document.getElementById('kovaToast');
    const bodyEl = document.getElementById('kovaToastBody');
    const linkEl = document.getElementById('kovaToastLink');
    if (!toastEl || !bodyEl || typeof bootstrap === 'undefined') return;

    bodyEl.textContent = message;
    if (linkEl) {
      linkEl.style.display = showCartLink ? 'inline-block' : 'none';
    }
    const toast = bootstrap.Toast.getOrCreateInstance(toastEl, { delay: 2800 });
    toast.show();
  }

  function renderStars(rating) {
    const full = Math.floor(rating);
    const half = rating - full >= 0.5;
    let html = '';
    for (let i = 0; i < 5; i++) {
      if (i < full) {
        html += '<i class="bi bi-star-fill"></i>';
      } else if (i === full && half) {
        html += '<i class="bi bi-star-half text-warning"></i>';
      } else {
        html += '<i class="bi bi-star text-warning"></i>';
      }
    }
    return html;
  }

  return {
    FREE_SHIPPING_THRESHOLD,
    getProducts,
    findProduct,
    getCart,
    getCartCount,
    addToCart,
    setItemQty,
    removeItem,
    clearCart,
    getPromoCode,
    applyPromoCode,
    clearPromo,
    getPromoInfo,
    formatMoney,
    updateCartBadges,
    showToast,
    renderStars
  };
})();

document.addEventListener('DOMContentLoaded', () => {
  window.KovaStore.updateCartBadges(false);
});
