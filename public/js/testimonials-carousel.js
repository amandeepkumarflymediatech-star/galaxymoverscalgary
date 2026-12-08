'use strict';

document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-testimonial-carousel]').forEach((carousel) => {
        const viewport = carousel.querySelector('[data-testimonial-viewport]');
        const slides = Array.from(carousel.querySelectorAll('[data-testimonial-slide]'));
        const previousButton = carousel.querySelector('[data-testimonial-prev]');
        const nextButton = carousel.querySelector('[data-testimonial-next]');
        const status = carousel.querySelector('[data-testimonial-status]');

        if (!viewport || !slides.length || !previousButton || !nextButton || !status) {
            return;
        }

        const getMetrics = () => {
            const track = slides[0].parentElement;
            const gap = Number.parseFloat(window.getComputedStyle(track).columnGap) || 0;
            const step = slides[0].getBoundingClientRect().width + gap;
            const visible = Math.max(1, Math.floor((viewport.clientWidth + gap) / step));

            return { gap, step, visible, maxIndex: Math.max(0, slides.length - visible) };
        };

        const update = () => {
            const { step, visible, maxIndex } = getMetrics();
            const current = Math.min(maxIndex, Math.max(0, Math.round(viewport.scrollLeft / step)));
            const lastVisible = Math.min(current + visible, slides.length);

            previousButton.disabled = current === 0;
            nextButton.disabled = current >= maxIndex;
            status.textContent = `${current + 1}–${lastVisible} of ${slides.length}`;
        };

        const move = (direction) => {
            const { step, visible, maxIndex } = getMetrics();
            const current = Math.min(maxIndex, Math.max(0, Math.round(viewport.scrollLeft / step)));
            const next = Math.min(maxIndex, Math.max(0, current + direction));
            const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

            viewport.scrollTo({
                left: next * step,
                behavior: reducedMotion ? 'auto' : 'smooth',
            });
        };

        previousButton.addEventListener('click', () => move(-1));
        nextButton.addEventListener('click', () => move(1));
        viewport.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update);
        update();
    });
});