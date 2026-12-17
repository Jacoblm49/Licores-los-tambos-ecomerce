if (!customElements.get('featured-product')) {
  customElements.define(
    'featured-product',
    class FeaturedProduct extends HTMLElement {
      connectedCallback() {
        this.sectionId = this.dataset.sectionId || '';
        this.hasVariants = this.dataset.hasVariants === 'true';

        const variantsScript = this.querySelector('[data-fp-variants]');
        this.variants = variantsScript
          ? JSON.parse(variantsScript.textContent.trim())
          : [];

        this.selectedOptions = [];
        this.querySelectorAll('[data-option-index].is-selected').forEach((btn) => {
          this.selectedOptions[parseInt(btn.dataset.optionIndex, 10)] = btn.dataset.value;
        });

        this.currentVariant = this.findMatchingVariant() || this.variants[0] || null;

        this.querySelectorAll('[data-option-index]').forEach((btn) => {
          btn.addEventListener('click', () => this.onOptionClick(btn));
        });

        this.querySelectorAll('[data-qty-change]').forEach((btn) => {
          btn.addEventListener('click', () => this.onQtyChange(btn));
        });

        const qtyInput = this.querySelector('.quantity__input');
        if (qtyInput) {
          qtyInput.addEventListener('change', () => {
            const min = parseInt(qtyInput.min || '1', 10);
            if (parseInt(qtyInput.value, 10) < min) qtyInput.value = min;
          });
        }
      }

      onOptionClick(btn) {
        const optionIndex = parseInt(btn.dataset.optionIndex, 10);

        btn
          .closest('[role="group"]')
          .querySelectorAll('[data-option-index]')
          .forEach((b) => {
            const sel = b === btn;
            b.classList.toggle('is-selected', sel);
            b.setAttribute('aria-checked', sel ? 'true' : 'false');
          });

        this.selectedOptions[optionIndex] = btn.dataset.value;
        this.currentVariant = this.findMatchingVariant() || this.variants[0] || null;
        this.updateUI();
      }

      onQtyChange(btn) {
        const qtyInput = this.querySelector('.quantity__input');
        if (!qtyInput) return;
        const delta = parseInt(btn.dataset.qtyChange, 10);
        const min = parseInt(qtyInput.min || '1', 10);
        const step = parseInt(qtyInput.step || '1', 10);
        const current = parseInt(qtyInput.value, 10) || min;
        qtyInput.value = Math.max(min, current + delta * step);
        qtyInput.dispatchEvent(new Event('input', { bubbles: true }));
      }

      findMatchingVariant() {
        if (!this.selectedOptions.length) return this.variants[0] || null;
        return (
          this.variants.find((v) =>
            v.options.every((opt, i) => opt === this.selectedOptions[i])
          ) || null
        );
      }

      updateUI() {
        const variant = this.currentVariant;
        if (!variant) return;

        const priceEl = this.querySelector('[data-fp-price]');
        if (priceEl) priceEl.textContent = variant.price_formatted;

        const unavailEl = this.querySelector('[data-fp-unavail]');
        if (unavailEl) unavailEl.hidden = variant.available;

        const detailLink = this.querySelector('[data-fp-detail-link]');
        if (detailLink && this.hasVariants) {
          if (!detailLink.dataset.fpBaseUrl) {
            detailLink.dataset.fpBaseUrl = detailLink.href.split('?')[0];
          }
          detailLink.href = `${detailLink.dataset.fpBaseUrl}?variant=${variant.id}`;
        }

        if (variant.image_src) {
          const img = this.querySelector('[data-fp-image]');
          if (img) {
            img.classList.add('is-loading');
            const next = new Image();
            next.onload = () => {
              img.srcset = '';
              img.sizes = '';
              img.src = variant.image_src;
              if (variant.image_alt) img.alt = variant.image_alt;
              img.classList.remove('is-loading');
            };
            next.src = variant.image_src;
          }
        }

        const waBtn = this.querySelector('whatsapp-order-button');
        if (waBtn) {
          waBtn.dataset.variantId = String(variant.id);
          waBtn.dataset.variantTitle = variant.title;
          waBtn.dataset.variantPrice = variant.price_formatted;
          waBtn.currentVariantId = String(variant.id);
          waBtn.currentVariantTitle = variant.title;
          waBtn.currentVariantPrice = variant.price_formatted;
          if (typeof waBtn.syncOrderLink === 'function') waBtn.syncOrderLink(false);
        }
      }
    }
  );
}
