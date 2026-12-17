if (!customElements.get('spotlight-curtain')) {
  customElements.define(
    'spotlight-curtain',
    class SpotlightCurtain extends HTMLElement {
      connectedCallback() {
        this.isOpen = false;

        // Closed: clicking anywhere on the wrapper opens
        this.addEventListener('click', () => {
          if (!this.isOpen) this.toggle();
        });

        // Open: clicking the visible edge strips (desktop) closes
        this.querySelectorAll('.sp-curtain__panel').forEach((panel) => {
          panel.addEventListener('click', (e) => {
            if (this.isOpen) {
              e.stopPropagation();
              this.toggle();
            }
          });
        });

        // Close button (mobile — appears when curtains are fully open)
        const closeBtn = this.querySelector('.sp-curtain__close-btn');
        if (closeBtn) {
          closeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggle();
          });
        }

        // Keyboard accessibility
        this.setAttribute('tabindex', '0');
        this.setAttribute('role', 'button');
        this.setAttribute('aria-expanded', 'false');
        this.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            this.toggle();
          }
        });

        // Scroll reveal via IntersectionObserver
        const target = this.closest('section') || this;
        if ('IntersectionObserver' in window) {
          const obs = new IntersectionObserver(
            (entries) => {
              entries.forEach((entry) => {
                if (entry.isIntersecting) {
                  this.classList.add('is-visible');
                  obs.unobserve(target);
                }
              });
            },
            { threshold: 0.1 }
          );
          obs.observe(target);
        } else {
          this.classList.add('is-visible');
        }
      }

      toggle() {
        this.isOpen = !this.isOpen;
        this.classList.toggle('is-open', this.isOpen);
        this.setAttribute('aria-expanded', String(this.isOpen));
      }
    }
  );
}
