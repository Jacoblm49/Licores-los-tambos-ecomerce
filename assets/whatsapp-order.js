if (!customElements.get('whatsapp-order-button')) {
  customElements.define(
    'whatsapp-order-button',
    class WhatsappOrderButton extends HTMLElement {
      constructor() {
        super();
        this.link = this.querySelector('[data-whatsapp-link]');
        this.qtyBadge = this.querySelector('[data-whatsapp-qty]');
        this.lastQuantity = null;
        this.variantChangeUnsubscriber = undefined;
        this.quantityUpdateUnsubscriber = undefined;

        this.handleQuantityEvent = this.handleQuantityEvent.bind(this);
        this.handleLinkClick = this.handleLinkClick.bind(this);
      }

      connectedCallback() {
        if (!this.link) return;

        this.productInfo = this.closest('product-info');
        this.sectionId = this.dataset.sectionId || this.productInfo?.dataset.section || '';
        this.currentVariantId = this.dataset.variantId || '';
        this.currentVariantTitle = this.dataset.variantTitle || '';
        this.currentVariantPrice = this.dataset.variantPrice || '';

        const listenerScope = this.productInfo || document;
        listenerScope.addEventListener('input', this.handleQuantityEvent);
        listenerScope.addEventListener('change', this.handleQuantityEvent);
        this.link.addEventListener('click', this.handleLinkClick);

        if (typeof subscribe === 'function' && typeof PUB_SUB_EVENTS !== 'undefined') {
          this.variantChangeUnsubscriber = subscribe(PUB_SUB_EVENTS.variantChange, ({ data }) => {
            if (!data) return;
            if (this.sectionId && data.sectionId && data.sectionId !== this.sectionId) return;
            this.handleVariantChange(data.variant);
          });

          this.quantityUpdateUnsubscriber = subscribe(PUB_SUB_EVENTS.quantityUpdate, () => {
            this.syncOrderLink(false);
          });
        }

        this.syncOrderLink(false);
      }

      disconnectedCallback() {
        const listenerScope = this.productInfo || document;
        listenerScope.removeEventListener('input', this.handleQuantityEvent);
        listenerScope.removeEventListener('change', this.handleQuantityEvent);
        this.link?.removeEventListener('click', this.handleLinkClick);

        this.variantChangeUnsubscriber?.();
        this.quantityUpdateUnsubscriber?.();
      }

      handleQuantityEvent(event) {
        if (event.target?.classList?.contains('quantity__input')) {
          this.syncOrderLink(true);
        }
      }

      handleLinkClick() {
        this.syncOrderLink(false);
      }

      handleVariantChange(variant) {
        if (variant) {
          this.currentVariantId = variant.id ? String(variant.id) : '';
          this.currentVariantTitle = variant.title || '';
        }
        const livePrice = this.readLivePrice();
        if (livePrice) {
          this.currentVariantPrice = livePrice;
        }
        this.syncOrderLink(false);
      }

      getQuantityInput() {
        if (this.productInfo) {
          return this.productInfo.querySelector('.quantity__input');
        }
        if (this.sectionId) {
          return document.getElementById(`Quantity-${this.sectionId}`);
        }
        return document.querySelector('.quantity__input');
      }

      getQuantity() {
        const input = this.getQuantityInput();
        if (!input) return 1;

        const min = Math.max(1, parseInt(input.min || input.dataset.min || '1', 10) || 1);
        const parsed = parseInt(input.value, 10);
        if (Number.isNaN(parsed) || parsed < min) return min;
        return parsed;
      }

      readLivePrice() {
        const scope = this.productInfo || document;
        const priceContainer = this.sectionId
          ? scope.querySelector(`#price-${this.sectionId}`)
          : scope.querySelector('.price');
        if (!priceContainer) return '';

        const priceNode =
          priceContainer.querySelector('.price--on-sale .price-item--sale') ||
          priceContainer.querySelector('.price__regular .price-item--regular') ||
          priceContainer.querySelector('.price-item--regular');

        return priceNode ? priceNode.textContent.replace(/\s+/g, ' ').trim() : '';
      }

      getProductUrl() {
        const baseUrl = this.dataset.productUrl || window.location.href.split('?')[0];
        const hasVariants = this.dataset.hasVariants === 'true';

        if (hasVariants && this.currentVariantId) {
          const separator = baseUrl.includes('?') ? '&' : '?';
          return `${baseUrl}${separator}variant=${this.currentVariantId}`;
        }
        return baseUrl;
      }

      buildMessage(quantity) {
        const productTitle = this.dataset.productTitle || document.title;
        const hasVariants = this.dataset.hasVariants === 'true';
        const variantTitle = this.currentVariantTitle;
        const unitPrice = this.readLivePrice() || this.currentVariantPrice;
        const productUrl = this.getProductUrl();
        const unitLabel = quantity === 1 ? 'unidad' : 'unidades';

        const lines = [
          '¡Hola Licores los tambos! Estaba por tu tienda online y me gustaría ordenar :',
          '',
          `• *Producto:* ${productTitle}`,
        ];

        if (hasVariants && variantTitle && variantTitle !== 'Default Title') {
          lines.push(`• *Presentación:* ${variantTitle}`);
        }

        lines.push(`• *Cantidad:* ${quantity} ${unitLabel}`);

        if (unitPrice) {
          lines.push(`• *Precio unitario:* ${unitPrice}`);
        }

        lines.push(`• *Enlace:* ${productUrl}`);
        lines.push('');
        lines.push('¿Me confirman disponibilidad para completar mi pedido? ¡Gracias!');

        return lines.join('\n');
      }

      updateQuantityBadge(quantity, animate) {
        if (!this.qtyBadge) return;

        const label = quantity === 1 ? '1 ud.' : `${quantity} uds.`;
        this.qtyBadge.textContent = label;

        if (animate && this.lastQuantity !== null && this.lastQuantity !== quantity) {
          this.qtyBadge.classList.remove('is-updated');
          void this.qtyBadge.offsetWidth;
          this.qtyBadge.classList.add('is-updated');
        }
        this.lastQuantity = quantity;
      }

      syncOrderLink(animateBadge) {
        if (!this.link) return;

        const phone = (this.dataset.phone || '573054539782').replace(/\D/g, '');
        const quantity = this.getQuantity();
        const message = this.buildMessage(quantity);

        this.link.href = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
        this.updateQuantityBadge(quantity, animateBadge);
      }
    }
  );
}
