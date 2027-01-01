/**
 * Shopping cart page controller for cart.html:
 * item list, quantity updates, item removal, promo codes, shipping options, and checkout confirmation.
 */
document.addEventListener('DOMContentLoaded', () => {
  const Store = window.KovaStore;

  const cartItemsListEl = document.getElementById('cartItemsList');
  const cartEmptyEl = document.getElementById('cartEmptyState');
  const cartContentEl = document.getElementById('cartContent');
  const cartItemCountLabel = document.getElementById('cartItemCountLabel');
  const clearCartBtn = document.getElementById('clearCartBtn');

  // Shipping progress bar
  const shippingProgressText = document.getElementById('shippingProgressText');
  const shippingProgressFill = document.getElementById('shippingProgressFill');

  // Summary elements
  const summarySubtotal = document.getElementById('summarySubtotal');
  const summaryDiscountRow = document.getElementById('summaryDiscountRow');
  const summaryDiscountLabel = document.getElementById('summaryDiscountLabel');
  const summaryDiscount = document.getElementById('summaryDiscount');
  const summaryShipping = document.getElementById('summaryShipping');
  const summaryTax = document.getElementById('summaryTax');
  const summaryTotal = document.getElementById('summaryTotal');
  const standardShippingLabel = document.getElementById('standardShippingPrice');

  // Promo controls
  const promoForm = document.getElementById('promoForm');
  const promoInput = document.getElementById('promoInput');
  const promoFeedback = document.getElementById('promoFeedback');
  const appliedPromoBadge = document.getElementById('appliedPromoBadge');
  const appliedPromoText = document.getElementById('appliedPromoText');
  const removePromoBtn = document.getElementById('removePromoBtn');

  // Shipping radio controls
  const shippingRadios = document.querySelectorAll('input[name="shippingMethod"]');

  // Checkout modal
  const checkoutBtn = document.getElementById('checkoutBtn');
  const checkoutModalEl = document.getElementById('checkoutModal');
  const checkoutModal = checkoutModalEl && typeof bootstrap !== 'undefined'
    ? new bootstrap.Modal(checkoutModalEl)
    : null;
  const checkoutForm = document.getElementById('checkoutForm');
  const checkoutStepForm = document.getElementById('checkoutStepForm');
  const checkoutStepSuccess = document.getElementById('checkoutStepSuccess');
  const checkoutTotalPreview = document.getElementById('checkoutTotalPreview');
  const orderNumberText = document.getElementById('orderNumberText');
  const orderPaymentSummary = document.getElementById('orderPaymentSummary');
  const checkoutError = document.getElementById('checkoutError');
  const placeOrderBtn = document.getElementById('placeOrderBtn');

  // Payment mode elements
  const paymentModeCards = document.querySelectorAll('[data-payment-card]');
  const paymentModeRadios = document.querySelectorAll('input[name="paymentMode"]');
  const panelCard = document.getElementById('panelCard');
  const panelOnlinePay = document.getElementById('panelOnlinePay');
  const panelNetbanking = document.getElementById('panelNetbanking');
  const panelCod = document.getElementById('panelCod');

  const cardNumberInput = document.getElementById('cardNumber');
  const cardExpiryInput = document.getElementById('cardExpiry');
  const cardCvvInput = document.getElementById('cardCvv');
  const cardBrandBadge = document.getElementById('cardBrandBadge');

  const walletOptionBtns = document.querySelectorAll('[data-wallet]');
  const onlinePayLabel = document.getElementById('onlinePayLabel');
  const onlinePayHandleInput = document.getElementById('onlinePayHandle');

  const bankSelect = document.getElementById('bankSelect');
  const bankUserIdInput = document.getElementById('bankUserId');

  let selectedPaymentMode = 'card';
  let selectedWallet = 'UPI ID';

  // Navbar search redirect from cart page
  const cartSearchForm = document.getElementById('searchForm');
  const cartSearchInput = document.getElementById('searchInput');
  if (cartSearchForm && cartSearchInput) {
    cartSearchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = cartSearchInput.value.trim();
      window.location.href = q ? `index.html?q=${encodeURIComponent(q)}` : 'index.html';
    });
  }

  let selectedShipping = 'standard';

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function calculateTotals(cart) {
    const subtotal = cart.reduce((sum, item) => {
      const product = Store.findProduct(item.id);
      return product ? sum + product.price * item.qty : sum;
    }, 0);

    const promoCode = Store.getPromoCode();
    const promoInfo = Store.getPromoInfo(promoCode);
    const discount = promoInfo ? subtotal * promoInfo.rate : 0;
    const discountedSubtotal = Math.max(0, subtotal - discount);

    const qualifiesFreeStandard = subtotal >= Store.FREE_SHIPPING_THRESHOLD;
    const standardCost = qualifiesFreeStandard ? 0 : 8.00;
    const shippingCost = cart.length === 0
      ? 0
      : selectedShipping === 'express'
        ? 15.00
        : standardCost;

    const tax = discountedSubtotal * 0.08;
    const total = discountedSubtotal + shippingCost + tax;

    return {
      subtotal,
      promoCode,
      promoInfo,
      discount,
      qualifiesFreeStandard,
      standardCost,
      shippingCost,
      tax,
      total
    };
  }

  function renderCart() {
    const cart = Store.getCart();
    const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);

    if (cartItemCountLabel) {
      cartItemCountLabel.textContent = `${totalItems} ${totalItems === 1 ? 'item' : 'items'}`;
    }

    if (cart.length === 0) {
      if (cartEmptyEl) cartEmptyEl.classList.remove('d-none');
      if (cartContentEl) cartContentEl.classList.add('d-none');
      return;
    }

    if (cartEmptyEl) cartEmptyEl.classList.add('d-none');
    if (cartContentEl) cartContentEl.classList.remove('d-none');

    if (cartItemsListEl) {
      cartItemsListEl.innerHTML = cart
        .map((item) => {
          const product = Store.findProduct(item.id);
          if (!product) return '';
          const lineTotal = product.price * item.qty;

          return `
            <div class="cart-item-row d-flex flex-column flex-sm-row align-items-sm-center gap-3" data-cart-id="${escapeHtml(product.id)}">
              <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" class="cart-thumb" />
              <div class="flex-grow-1">
                <div class="d-flex justify-content-between align-items-start gap-2">
                  <div>
                    <span class="product-category d-block">${escapeHtml(product.category)}</span>
                    <h2 class="h6 fw-bold mb-1">${escapeHtml(product.name)}</h2>
                    <div class="text-muted small">${Store.formatMoney(product.price)} each</div>
                  </div>
                  <div class="text-end">
                    <div class="fw-bold fs-6">${Store.formatMoney(lineTotal)}</div>
                  </div>
                </div>
                <div class="d-flex align-items-center justify-content-between mt-3">
                  <div class="qty-stepper" aria-label="Quantity selector">
                    <button type="button" data-qty-dec="${escapeHtml(product.id)}" aria-label="Decrease quantity">
                      <i class="bi bi-dash"></i>
                    </button>
                    <span>${item.qty}</span>
                    <button type="button" data-qty-inc="${escapeHtml(product.id)}" aria-label="Increase quantity">
                      <i class="bi bi-plus"></i>
                    </button>
                  </div>
                  <button type="button" class="btn btn-link btn-sm text-danger text-decoration-none px-0" data-remove-item="${escapeHtml(product.id)}">
                    <i class="bi bi-trash3 me-1"></i>Remove
                  </button>
                </div>
              </div>
            </div>
          `;
        })
        .join('');
    }

    const totals = calculateTotals(cart);

    // Update free shipping progress bar
    if (shippingProgressText && shippingProgressFill) {
      const pct = Math.min(100, (totals.subtotal / Store.FREE_SHIPPING_THRESHOLD) * 100);
      shippingProgressFill.style.width = `${pct}%`;
      if (totals.qualifiesFreeStandard) {
        shippingProgressText.innerHTML =
          '<i class="bi bi-check-circle-fill text-success me-1"></i> You have unlocked <strong>FREE Standard Shipping</strong>!';
      } else {
        const remaining = Store.FREE_SHIPPING_THRESHOLD - totals.subtotal;
        shippingProgressText.innerHTML =
          `Add <strong>${Store.formatMoney(remaining)}</strong> more to unlock free standard shipping.`;
      }
    }

    if (standardShippingLabel) {
      standardShippingLabel.textContent = totals.qualifiesFreeStandard ? 'Free' : Store.formatMoney(8);
    }

    if (summarySubtotal) summarySubtotal.textContent = Store.formatMoney(totals.subtotal);

    if (summaryDiscountRow && summaryDiscount && summaryDiscountLabel) {
      if (totals.discount > 0 && totals.promoInfo) {
        summaryDiscountRow.classList.remove('d-none');
        summaryDiscountLabel.textContent = `Discount (${totals.promoCode})`;
        summaryDiscount.textContent = `-${Store.formatMoney(totals.discount)}`;
      } else {
        summaryDiscountRow.classList.add('d-none');
      }
    }

    if (appliedPromoBadge && appliedPromoText) {
      if (totals.promoCode && totals.promoInfo) {
        appliedPromoBadge.classList.remove('d-none');
        appliedPromoText.textContent = `${totals.promoCode} · ${Math.round(totals.promoInfo.rate * 100)}% off`;
      } else {
        appliedPromoBadge.classList.add('d-none');
      }
    }

    if (summaryShipping) {
      summaryShipping.textContent = totals.shippingCost === 0 ? 'Free' : Store.formatMoney(totals.shippingCost);
    }
    if (summaryTax) summaryTax.textContent = Store.formatMoney(totals.tax);
    if (summaryTotal) summaryTotal.textContent = Store.formatMoney(totals.total);
    if (checkoutTotalPreview) checkoutTotalPreview.textContent = Store.formatMoney(totals.total);
  }

  // Event handlers
  if (cartItemsListEl) {
    cartItemsListEl.addEventListener('click', (e) => {
      const incBtn = e.target.closest('[data-qty-inc]');
      if (incBtn) {
        const id = incBtn.getAttribute('data-qty-inc');
        const current = Store.getCart().find((i) => i.id === id);
        if (current) {
          Store.setItemQty(id, current.qty + 1);
          renderCart();
        }
        return;
      }

      const decBtn = e.target.closest('[data-qty-dec]');
      if (decBtn) {
        const id = decBtn.getAttribute('data-qty-dec');
        const current = Store.getCart().find((i) => i.id === id);
        if (current) {
          Store.setItemQty(id, current.qty - 1);
          renderCart();
        }
        return;
      }

      const removeBtn = e.target.closest('[data-remove-item]');
      if (removeBtn) {
        const id = removeBtn.getAttribute('data-remove-item');
        const product = Store.findProduct(id);
        Store.removeItem(id);
        renderCart();
        if (product) {
          Store.showToast(`Removed "${product.name}" from your cart.`, false);
        }
      }
    });
  }

  if (clearCartBtn) {
    clearCartBtn.addEventListener('click', () => {
      Store.clearCart();
      renderCart();
      Store.showToast('Shopping cart cleared.', false);
    });
  }

  shippingRadios.forEach((radio) => {
    radio.addEventListener('change', (e) => {
      selectedShipping = e.target.value;
      renderCart();
    });
  });

  if (promoForm && promoInput && promoFeedback) {
    promoForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const result = Store.applyPromoCode(promoInput.value);
      if (result.valid) {
        promoFeedback.className = 'small mt-2 text-success';
        promoFeedback.textContent = `Applied ${result.label}.`;
        promoInput.value = '';
        renderCart();
      } else {
        promoFeedback.className = 'small mt-2 text-danger';
        promoFeedback.textContent = result.message;
      }
    });
  }

  if (removePromoBtn && promoFeedback) {
    removePromoBtn.addEventListener('click', () => {
      Store.clearPromo();
      promoFeedback.textContent = '';
      renderCart();
    });
  }

  function setPaymentMode(mode) {
    selectedPaymentMode = mode;

    paymentModeCards.forEach((card) => {
      const cardMode = card.getAttribute('data-payment-card');
      card.classList.toggle('active', cardMode === mode);
    });

    const panels = {
      card: panelCard,
      'online-pay': panelOnlinePay,
      netbanking: panelNetbanking,
      cod: panelCod
    };

    Object.entries(panels).forEach(([key, panel]) => {
      if (panel) panel.classList.toggle('d-none', key !== mode);
    });

    // Toggle required fields so hidden panels do not block submission
    if (cardNumberInput) cardNumberInput.required = mode === 'card';
    if (cardExpiryInput) cardExpiryInput.required = mode === 'card';
    if (cardCvvInput) cardCvvInput.required = mode === 'card';
    if (onlinePayHandleInput) onlinePayHandleInput.required = mode === 'online-pay';
    if (bankSelect) bankSelect.required = mode === 'netbanking';
    if (bankUserIdInput) bankUserIdInput.required = mode === 'netbanking';

    if (placeOrderBtn) {
      placeOrderBtn.textContent = mode === 'cod'
        ? 'Confirm Order (Cash on Delivery)'
        : 'Pay & Place Demo Order';
    }

    if (checkoutError) {
      checkoutError.classList.add('d-none');
      checkoutError.textContent = '';
    }
  }

  paymentModeRadios.forEach((radio) => {
    radio.addEventListener('change', (e) => {
      setPaymentMode(e.target.value);
    });
  });

  walletOptionBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedWallet = btn.getAttribute('data-wallet') || 'UPI ID';
      walletOptionBtns.forEach((b) => b.classList.toggle('active', b === btn));
      if (onlinePayLabel && onlinePayHandleInput) {
        if (selectedWallet === 'UPI ID') {
          onlinePayLabel.textContent = 'Enter UPI ID';
          onlinePayHandleInput.placeholder = 'alex@okaxis';
        } else {
          onlinePayLabel.textContent = `${selectedWallet} Email or Phone`;
          onlinePayHandleInput.placeholder = 'alex@example.com';
        }
      }
    });
  });

  if (cardNumberInput) {
    cardNumberInput.addEventListener('input', (e) => {
      const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
      e.target.value = digits.replace(/(.{4})/g, '$1 ').trim();
      if (cardBrandBadge) {
        if (digits.startsWith('4')) cardBrandBadge.textContent = 'Visa';
        else if (digits.startsWith('5')) cardBrandBadge.textContent = 'Mastercard';
        else if (digits.startsWith('3')) cardBrandBadge.textContent = 'Amex';
        else if (digits.startsWith('6')) cardBrandBadge.textContent = 'RuPay / Discover';
        else cardBrandBadge.textContent = 'Card';
      }
    });
  }

  if (cardExpiryInput) {
    cardExpiryInput.addEventListener('input', (e) => {
      const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
      e.target.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
    });
  }

  if (checkoutBtn && checkoutModal) {
    checkoutBtn.addEventListener('click', () => {
      if (checkoutStepForm) checkoutStepForm.classList.remove('d-none');
      if (checkoutStepSuccess) checkoutStepSuccess.classList.add('d-none');
      setPaymentMode(selectedPaymentMode);
      renderCart();
      checkoutModal.show();
    });
  }

  function showCheckoutError(msg) {
    if (!checkoutError) return;
    checkoutError.textContent = msg;
    checkoutError.classList.remove('d-none');
  }

  function buildPaymentSummary() {
    if (selectedPaymentMode === 'card') {
      const digits = (cardNumberInput ? cardNumberInput.value : '').replace(/\D/g, '');
      const last4 = digits.slice(-4) || '0000';
      const brand = cardBrandBadge ? cardBrandBadge.textContent : 'Card';
      return `Paid via ${brand} (•••• ${last4})`;
    }
    if (selectedPaymentMode === 'online-pay') {
      const handle = onlinePayHandleInput ? onlinePayHandleInput.value.trim() : '';
      return `Paid via ${selectedWallet}${handle ? ` (${handle})` : ''}`;
    }
    if (selectedPaymentMode === 'netbanking') {
      const bank = bankSelect ? bankSelect.value : 'Bank';
      return `Paid via Online Banking (${bank})`;
    }
    return 'Payment Mode: Cash on Delivery';
  }

  if (checkoutForm) {
    checkoutForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (checkoutError) checkoutError.classList.add('d-none');

      if (selectedPaymentMode === 'card') {
        const cardDigits = (cardNumberInput ? cardNumberInput.value : '').replace(/\D/g, '');
        const expiryVal = cardExpiryInput ? cardExpiryInput.value.trim() : '';
        const cvvVal = (cardCvvInput ? cardCvvInput.value : '').replace(/\D/g, '');
        if (cardDigits.length < 13) {
          showCheckoutError('Please enter a valid 13–16 digit card number.');
          return;
        }
        if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiryVal)) {
          showCheckoutError('Please enter a valid expiry date in MM/YY format.');
          return;
        }
        if (cvvVal.length < 3) {
          showCheckoutError('Please enter a valid 3 or 4 digit CVV.');
          return;
        }
      } else if (selectedPaymentMode === 'online-pay') {
        const handle = onlinePayHandleInput ? onlinePayHandleInput.value.trim() : '';
        if (handle.length < 4) {
          showCheckoutError(`Please enter a valid ${selectedWallet} ID or handle.`);
          return;
        }
      } else if (selectedPaymentMode === 'netbanking') {
        if (!bankSelect || !bankSelect.value) {
          showCheckoutError('Please select your bank for Online Banking.');
          return;
        }
      }

      const paymentSummaryText = buildPaymentSummary();
      const randomOrder = `KOVA-${Math.floor(100000 + Math.random() * 900000)}`;
      if (orderNumberText) orderNumberText.textContent = randomOrder;
      if (orderPaymentSummary) orderPaymentSummary.textContent = paymentSummaryText;
      Store.clearCart();
      renderCart();
      if (checkoutStepForm) checkoutStepForm.classList.add('d-none');
      if (checkoutStepSuccess) checkoutStepSuccess.classList.remove('d-none');
    });
  }

  setPaymentMode('card');
  renderCart();
});
