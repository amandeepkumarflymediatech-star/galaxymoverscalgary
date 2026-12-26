'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import type { CompiledPage } from '@/lib/pages';

interface PageRendererProps {
  page: CompiledPage;
}

declare global {
  interface Window {
    turnstile?: {
      render: (el: Element) => void;
    };
  }
}

export default function PageRenderer({ page }: PageRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const cleanups: Array<() => void> = [];

    // 1. Prevent past date selection on all date pickers
    const todayStr = new Date().toISOString().split('T')[0];
    root.querySelectorAll<HTMLInputElement>('input[type="date"]').forEach((input) => {
      if (!input.getAttribute('min')) {
        input.setAttribute('min', todayStr);
      }
    });

    // 2. Placeholder links
    root.querySelectorAll('[data-placeholder-url="true"]').forEach((el) => {
      const handler = (e: Event) => e.preventDefault();
      el.addEventListener('click', handler);
      cleanups.push(() => el.removeEventListener('click', handler));
    });

    // 3. Intercept internal navigation clicks for SPA routing
    const handleLinkClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const anchor = (event.target as HTMLElement | null)?.closest('a');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('tel:') || href.startsWith('mailto:')) {
        return;
      }
      if (anchor.getAttribute('target') === '_blank' || anchor.hasAttribute('download')) {
        return;
      }

      try {
        const targetUrl = new URL(href, window.location.href);
        if (
          targetUrl.origin === window.location.origin ||
          targetUrl.hostname === 'galaxymoverscalgary.ca' ||
          targetUrl.hostname === 'www.galaxymoverscalgary.ca'
        ) {
          // Do not intercept direct file downloads
          if (/\.(pdf|jpg|jpeg|png|webp|svg|zip|arw)$/i.test(targetUrl.pathname)) {
            return;
          }
          event.preventDefault();
          let nextPath = targetUrl.pathname;
          if (!nextPath.endsWith('/')) nextPath += '/';
          router.push(`${nextPath}${targetUrl.search}${targetUrl.hash}`);
        }
      } catch {
        // Ignore malformed URLs
      }
    };
    root.addEventListener('click', handleLinkClick);
    cleanups.push(() => root.removeEventListener('click', handleLinkClick));

    // 4. Intercept form submissions to /api/submit
    const handleFormSubmit = async (event: SubmitEvent) => {
      const form = event.target as HTMLFormElement | null;
      if (!form || form.tagName !== 'FORM') return;
      event.preventDefault();

      const submitBtn = form.querySelector<HTMLButtonElement>('button[type="submit"], input[type="submit"]');
      const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        if (submitBtn.tagName === 'BUTTON') {
          submitBtn.textContent = 'Sending...';
        }
      }

      let statusBanner = form.querySelector<HTMLDivElement>('.nextjs-form-status');
      if (!statusBanner) {
        statusBanner = document.createElement('div');
        statusBanner.className = 'nextjs-form-status';
        form.appendChild(statusBanner);
      }
      statusBanner.className = 'nextjs-form-status';
      statusBanner.textContent = '';

      try {
        const formData = new FormData(form);
        formData.append('_sourceRoute', page.route);
        const payload = Object.fromEntries(formData.entries());
        const services = formData.getAll('services[]');
        if (services.length > 0) {
          (payload as Record<string, unknown>)['services'] = services;
        }

        const res = await fetch('/api/submit/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };

        if (res.ok && data.ok) {
          statusBanner.className = 'nextjs-form-status is-success';
          statusBanner.textContent =
            data.message ||
            'Thank you! Your request has been received. Our Calgary team will contact you shortly.';
          form.reset();
        } else {
          statusBanner.className = 'nextjs-form-status is-error';
          statusBanner.textContent =
            data.error || 'Please check the required fields and try again.';
        }
      } catch {
        statusBanner.className = 'nextjs-form-status is-error';
        statusBanner.textContent =
          'Network error sending request. Please call us directly at 403-618-9052.';
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          if (submitBtn.tagName === 'BUTTON') {
            submitBtn.innerHTML = originalBtnHtml;
          }
        }
      }
    };
    root.addEventListener('submit', handleFormSubmit);
    cleanups.push(() => root.removeEventListener('submit', handleFormSubmit));

    // 5. Scroll reveal animation (never delay above-the-fold hero content)
    const revealItems = root.querySelectorAll<HTMLElement>('.homepage .reveal');
    if ('IntersectionObserver' in window && revealItems.length) {
      revealItems.forEach((item) => {
        if (item.closest('.home-hero')) return;
        item.style.animationPlayState = 'paused';
      });
      const revealObserver = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            (entry.target as HTMLElement).style.animationPlayState = 'running';
            observer.unobserve(entry.target);
          });
        },
        { threshold: 0.12 }
      );
      revealItems.forEach((item) => {
        if (!item.closest('.home-hero')) {
          revealObserver.observe(item);
        }
      });
      cleanups.push(() => revealObserver.disconnect());
    }

    // 6. Testimonials Carousel
    root.querySelectorAll<HTMLElement>('[data-testimonial-carousel]').forEach((carousel) => {
      const viewport = carousel.querySelector<HTMLElement>('[data-testimonial-viewport]');
      const slides = Array.from(carousel.querySelectorAll<HTMLElement>('[data-testimonial-slide]'));
      const previousButton = carousel.querySelector<HTMLButtonElement>('[data-testimonial-prev]');
      const nextButton = carousel.querySelector<HTMLButtonElement>('[data-testimonial-next]');
      const status = carousel.querySelector<HTMLElement>('[data-testimonial-status]');

      if (!viewport || !slides.length || !previousButton || !nextButton || !status) return;

      const getMetrics = () => {
        const track = slides[0].parentElement as HTMLElement;
        const gap = Number.parseFloat(window.getComputedStyle(track).columnGap) || 0;
        const step = slides[0].getBoundingClientRect().width + gap;
        const visible = Math.max(1, Math.floor((viewport.clientWidth + gap) / step));
        return { gap, step, visible, maxIndex: Math.max(0, slides.length - visible) };
      };

      const update = () => {
        const { step, visible, maxIndex } = getMetrics();
        if (!step) return;
        const current = Math.min(maxIndex, Math.max(0, Math.round(viewport.scrollLeft / step)));
        const lastVisible = Math.min(current + visible, slides.length);
        previousButton.disabled = current === 0;
        nextButton.disabled = current >= maxIndex;
        status.textContent = `${current + 1}–${lastVisible} of ${slides.length}`;
      };

      const move = (direction: number) => {
        const { step, maxIndex } = getMetrics();
        const current = Math.min(maxIndex, Math.max(0, Math.round(viewport.scrollLeft / step)));
        const next = Math.min(maxIndex, Math.max(0, current + direction));
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        viewport.scrollTo({
          left: next * step,
          behavior: reducedMotion ? 'auto' : 'smooth',
        });
      };

      const onPrev = () => move(-1);
      const onNext = () => move(1);
      previousButton.addEventListener('click', onPrev);
      nextButton.addEventListener('click', onNext);
      viewport.addEventListener('scroll', update, { passive: true });
      window.addEventListener('resize', update);
      update();

      cleanups.push(() => {
        previousButton.removeEventListener('click', onPrev);
        nextButton.removeEventListener('click', onNext);
        viewport.removeEventListener('scroll', update);
        window.removeEventListener('resize', update);
      });
    });

    // 7. Business License Gallery + Lightbox
    const gallery = root.querySelector<HTMLElement>('[data-gallery]');
    const galleryModal = root.querySelector<HTMLElement>('[data-gallery-modal]');
    const galleryItems = gallery
      ? Array.from(gallery.querySelectorAll<HTMLElement>('.license-gallery__item'))
      : [];

    if (gallery && galleryItems.length) {
      const galleryTrack = gallery.querySelector<HTMLElement>('.license-gallery__grid');
      const galleryCurrent = gallery.querySelector<HTMLElement>('[data-gallery-current]');
      const galleryPrev = gallery.querySelector<HTMLButtonElement>('[data-gallery-prev]');
      const galleryNext = gallery.querySelector<HTMLButtonElement>('[data-gallery-next]');
      let galleryIndex = 0;

      const getPerView = () => (window.innerWidth <= 620 ? 1 : window.innerWidth <= 900 ? 2 : 3);
      const updateGallery = () => {
        const perView = getPerView();
        const maxIndex = Math.max(0, galleryItems.length - perView);
        galleryIndex = Math.min(galleryIndex, maxIndex);
        const step = galleryItems[0].getBoundingClientRect().width + 16;
        if (galleryTrack) {
          galleryTrack.style.transform = `translateX(-${galleryIndex * step}px)`;
        }
        if (galleryCurrent) {
          galleryCurrent.textContent = String(galleryIndex + 1).padStart(2, '0');
        }
        if (galleryPrev) galleryPrev.disabled = galleryIndex === 0;
        if (galleryNext) galleryNext.disabled = galleryIndex === maxIndex;
      };

      const onPrev = () => {
        galleryIndex = Math.max(0, galleryIndex - 1);
        updateGallery();
      };
      const onNext = () => {
        const maxIndex = Math.max(0, galleryItems.length - getPerView());
        galleryIndex = Math.min(maxIndex, galleryIndex + 1);
        updateGallery();
      };

      galleryPrev?.addEventListener('click', onPrev);
      galleryNext?.addEventListener('click', onNext);
      window.addEventListener('resize', updateGallery);
      updateGallery();
      cleanups.push(() => {
        galleryPrev?.removeEventListener('click', onPrev);
        galleryNext?.removeEventListener('click', onNext);
        window.removeEventListener('resize', updateGallery);
      });

      if (galleryModal) {
        const modalImage = galleryModal.querySelector<HTMLImageElement>('[data-gallery-modal-image]');
        const modalCaption = galleryModal.querySelector<HTMLElement>('[data-gallery-modal-caption]');
        const modalPrev = galleryModal.querySelector<HTMLButtonElement>('[data-gallery-modal-prev]');
        const modalNext = galleryModal.querySelector<HTMLButtonElement>('[data-gallery-modal-next]');
        const closeModalButtons = galleryModal.querySelectorAll('[data-gallery-close]');
        let modalIndex = 0;

        const setModalImage = (index: number) => {
          modalIndex = (index + galleryItems.length) % galleryItems.length;
          const image = galleryItems[modalIndex].querySelector('img');
          const caption = galleryItems[modalIndex].querySelector('figcaption');
          if (modalImage && image) {
            modalImage.src = image.currentSrc || image.src;
            modalImage.alt = image.alt;
          }
          if (modalCaption && image) {
            modalCaption.textContent = caption ? caption.textContent?.trim() || '' : image.alt;
          }
        };

        const closeModal = () => {
          galleryModal.hidden = true;
          galleryModal.setAttribute('aria-hidden', 'true');
          document.body.classList.remove('is-lightbox-open');
        };

        const openTriggers = Array.from(gallery.querySelectorAll<HTMLElement>('[data-gallery-open]'));
        const openHandlers = openTriggers.map((trigger) => {
          const h = () => {
            setModalImage(Number(trigger.dataset.galleryOpen));
            galleryModal.hidden = false;
            galleryModal.setAttribute('aria-hidden', 'false');
            document.body.classList.add('is-lightbox-open');
            galleryModal.querySelector<HTMLElement>('.license-lightbox__close')?.focus();
          };
          trigger.addEventListener('click', h);
          return () => trigger.removeEventListener('click', h);
        });

        const onModalPrev = () => setModalImage(modalIndex - 1);
        const onModalNext = () => setModalImage(modalIndex + 1);
        const onKeyDown = (event: KeyboardEvent) => {
          if (galleryModal.hidden) return;
          if (event.key === 'Escape') closeModal();
          else if (event.key === 'ArrowLeft') setModalImage(modalIndex - 1);
          else if (event.key === 'ArrowRight') setModalImage(modalIndex + 1);
        };

        closeModalButtons.forEach((b) => b.addEventListener('click', closeModal));
        modalPrev?.addEventListener('click', onModalPrev);
        modalNext?.addEventListener('click', onModalNext);
        document.addEventListener('keydown', onKeyDown);

        cleanups.push(() => {
          openHandlers.forEach((fn) => fn());
          closeModalButtons.forEach((b) => b.removeEventListener('click', closeModal));
          modalPrev?.removeEventListener('click', onModalPrev);
          modalNext?.removeEventListener('click', onModalNext);
          document.removeEventListener('keydown', onKeyDown);
          document.body.classList.remove('is-lightbox-open');
        });
      }
    }

    // 8. Photo Gallery Lightbox
    const photoGallery = root.querySelector<HTMLElement>('[data-photo-gallery]');
    const photoGalleryModal = root.querySelector<HTMLElement>('[data-photo-gallery-modal]');
    const photoGalleryItems = photoGallery
      ? Array.from(photoGallery.querySelectorAll<HTMLElement>('[data-photo-gallery-item]'))
      : [];

    if (photoGallery && photoGalleryModal && photoGalleryItems.length) {
      const modalImage = photoGalleryModal.querySelector<HTMLImageElement>('[data-photo-gallery-image]');
      const modalTitle = photoGalleryModal.querySelector<HTMLElement>('[data-photo-gallery-title]');
      const modalCaption = photoGalleryModal.querySelector<HTMLElement>('[data-photo-gallery-caption]');
      const modalCounter = photoGalleryModal.querySelector<HTMLElement>('[data-photo-gallery-counter]');
      const previousButton = photoGalleryModal.querySelector<HTMLButtonElement>('[data-photo-gallery-prev]');
      const nextButton = photoGalleryModal.querySelector<HTMLButtonElement>('[data-photo-gallery-next]');
      const closeButtons = photoGalleryModal.querySelectorAll('[data-photo-gallery-close]');
      let photoGalleryIndex = 0;
      let previouslyFocused: HTMLElement | null = null;

      const setPhotoGalleryImage = (index: number) => {
        photoGalleryIndex = (index + photoGalleryItems.length) % photoGalleryItems.length;
        const item = photoGalleryItems[photoGalleryIndex];
        const image = item.querySelector('img');
        const title = item.querySelector('figcaption strong');
        const caption = item.querySelector('figcaption small');
        if (modalImage && image) {
          modalImage.src = image.currentSrc || image.src;
          modalImage.alt = image.alt;
        }
        if (modalTitle && image) modalTitle.textContent = title?.textContent || image.alt;
        if (modalCaption) modalCaption.textContent = caption?.textContent || '';
        if (modalCounter) {
          modalCounter.textContent = `${String(photoGalleryIndex + 1).padStart(2, '0')} / ${String(
            photoGalleryItems.length
          ).padStart(2, '0')}`;
        }
      };

      const closePhotoGallery = () => {
        photoGalleryModal.hidden = true;
        photoGalleryModal.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('is-photo-gallery-lightbox-open');
        previouslyFocused?.focus();
      };

      const openTriggers = Array.from(
        photoGallery.querySelectorAll<HTMLElement>('[data-photo-gallery-open]')
      );
      const openHandlers = openTriggers.map((trigger) => {
        const h = () => {
          previouslyFocused = trigger;
          setPhotoGalleryImage(Number(trigger.dataset.photoGalleryOpen));
          photoGalleryModal.hidden = false;
          photoGalleryModal.setAttribute('aria-hidden', 'false');
          document.body.classList.add('is-photo-gallery-lightbox-open');
          photoGalleryModal.querySelector<HTMLElement>('.photo-gallery-lightbox__close')?.focus();
        };
        trigger.addEventListener('click', h);
        return () => trigger.removeEventListener('click', h);
      });

      const onPrev = () => setPhotoGalleryImage(photoGalleryIndex - 1);
      const onNext = () => setPhotoGalleryImage(photoGalleryIndex + 1);
      const onKeyDown = (event: KeyboardEvent) => {
        if (photoGalleryModal.hidden) return;
        if (event.key === 'Escape') closePhotoGallery();
        else if (event.key === 'ArrowLeft') setPhotoGalleryImage(photoGalleryIndex - 1);
        else if (event.key === 'ArrowRight') setPhotoGalleryImage(photoGalleryIndex + 1);
      };

      closeButtons.forEach((b) => b.addEventListener('click', closePhotoGallery));
      previousButton?.addEventListener('click', onPrev);
      nextButton?.addEventListener('click', onNext);
      document.addEventListener('keydown', onKeyDown);

      cleanups.push(() => {
        openHandlers.forEach((fn) => fn());
        closeButtons.forEach((b) => b.removeEventListener('click', closePhotoGallery));
        previousButton?.removeEventListener('click', onPrev);
        nextButton?.removeEventListener('click', onNext);
        document.removeEventListener('keydown', onKeyDown);
        document.body.classList.remove('is-photo-gallery-lightbox-open');
      });
    }

    // 9. Load & render Cloudflare Turnstile on-demand only on pages with a widget
    const configuredSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    const turnstileNodes = Array.from(root.querySelectorAll<HTMLElement>('.cf-turnstile'));
    if (page.hasTurnstile || turnstileNodes.length > 0) {
      const renderAllTurnstiles = () => {
        turnstileNodes.forEach((el) => {
          if (configuredSiteKey) {
            el.setAttribute('data-sitekey', configuredSiteKey);
          }
          if (window.turnstile && !el.hasChildNodes()) {
            try {
              window.turnstile.render(el);
            } catch {
              // Ignore duplicate or local render errors
            }
          }
        });
      };

      const ensureTurnstileLoaded = () => {
        if (window.turnstile) {
          renderAllTurnstiles();
          return;
        }
        const existingScript = document.querySelector<HTMLScriptElement>(
          'script[data-gm-turnstile="1"]'
        );
        if (existingScript) {
          existingScript.addEventListener('load', renderAllTurnstiles, { once: true });
          return;
        }
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        script.dataset.gmTurnstile = '1';
        script.addEventListener('load', renderAllTurnstiles, { once: true });
        document.head.appendChild(script);
      };

      const firstWidget = turnstileNodes[0];
      if (firstWidget && 'IntersectionObserver' in window) {
        const tsObserver = new IntersectionObserver(
          (entries, obs) => {
            if (entries.some((e) => e.isIntersecting)) {
              ensureTurnstileLoaded();
              obs.disconnect();
            }
          },
          { rootMargin: '250px' }
        );
        tsObserver.observe(firstWidget);
        cleanups.push(() => tsObserver.disconnect());
      } else {
        ensureTurnstileLoaded();
      }
    }

    // 10. Execute page-specific scripts (e.g., location/service carousels)
    let cancelled = false;
    if (page.pageJs.length > 0) {
      (async () => {
        for (const src of page.pageJs) {
          if (cancelled) break;
          try {
            const res = await fetch(src);
            if (!res.ok) continue;
            const code = await res.text();
            if (cancelled) break;

            // Temporarily capture DOMContentLoaded listeners registered by legacy scripts
            const originalAddEventListener = document.addEventListener.bind(document);
            const queuedCallbacks: Array<() => void> = [];
            document.addEventListener = ((
              type: string,
              listener: EventListenerOrEventListenerObject,
              options?: boolean | AddEventListenerOptions
            ) => {
              if (type === 'DOMContentLoaded' && typeof listener === 'function') {
                queuedCallbacks.push(() => listener(new Event('DOMContentLoaded')));
                return;
              }
              return originalAddEventListener(type, listener, options);
            }) as typeof document.addEventListener;

            try {
              const fn = new Function(code);
              fn();
            } finally {
              document.addEventListener = originalAddEventListener;
            }

            for (const cb of queuedCallbacks) {
              cb();
            }
          } catch {
            // Ignore non-critical legacy script errors
          }
        }
      })();
    }

    // 11. Dynamic Blog Post View Counter
    const isBlogPost =
      page.category === 'blog-post' || Boolean(root.querySelector('.blog-post'));
    if (isBlogPost && page.slug) {
      const metaEl = root.querySelector('.blog-post__header .blog-card__meta');
      let viewEl = metaEl?.querySelector<HTMLSpanElement>('.blog-view-count') ?? null;
      if (metaEl && !viewEl) {
        viewEl = document.createElement('span');
        viewEl.className = 'blog-view-count';
        const initialCount = page.viewCount ?? 0;
        viewEl.textContent = `${initialCount} ${initialCount === 1 ? 'view' : 'views'}`;
        metaEl.appendChild(viewEl);
      }

      const storageKey = `gm_viewed_${page.slug}`;
      const alreadyViewed =
        typeof window !== 'undefined' && window.sessionStorage.getItem(storageKey) === '1';

      if (!alreadyViewed) {
        if (typeof window !== 'undefined') {
          window.sessionStorage.setItem(storageKey, '1');
        }
        fetch('/api/views/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ slug: page.slug }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((d: { viewCount?: number } | null) => {
            if (d && typeof d.viewCount === 'number' && viewEl) {
              viewEl.textContent = `${d.viewCount} ${d.viewCount === 1 ? 'view' : 'views'}`;
            }
          })
          .catch(() => {
            // ignore network errors
          });
      }
    }

    return () => {
      cancelled = true;
      cleanups.forEach((fn) => fn());
    };
  }, [page.route, page.contentHtml, page.pageJs, page.hasTurnstile, router]);

  return (
    <>
      {page.pageCss.map((href) => (
        <link key={href} rel="stylesheet" href={href} precedence="default" />
      ))}
      {page.inlineStyles.map((css, idx) => (
        <style key={idx} dangerouslySetInnerHTML={{ __html: css }} />
      ))}
      <div
        ref={containerRef}
        dangerouslySetInnerHTML={{ __html: page.contentHtml }}
      />
    </>
  );
}
