/**
 * Galaxy Movers Calgary - Interprovincial Routes Carousel & UI Script (V3.1)
 * Seamless 3-Card Desktop View • 2-Card Tablet • 1-Card Mobile
 * Full Touch Gesture Support (Swipe Left / Swipe Right) & Responsive Buttons
 */

document.addEventListener('DOMContentLoaded', () => {
    initServiceCarousel();
    initSmoothAnchors();
});

function initServiceCarousel() {
    const wrap = document.querySelector('.route-carousel-wrap');
    if (!wrap) return;

    const track = wrap.querySelector('.route-carousel-track');
    const cards = wrap.querySelectorAll('.route-service-card');
    const prevBtn = wrap.querySelector('.route-carousel-prev');
    const nextBtn = wrap.querySelector('.route-carousel-next');
    const dotsContainer = wrap.querySelector('.route-carousel-dots');

    if (!track || cards.length === 0) return;

    let currentIndex = 0;
    const totalCards = cards.length;

    function getVisibleCount() {
        const width = window.innerWidth;
        if (width <= 640) return 1;
        if (width <= 992) return 2;
        return 3;
    }

    function getMaxIndex() {
        return Math.max(0, totalCards - getVisibleCount());
    }

    function updateCarousel() {
        const maxIdx = getMaxIndex();
        if (currentIndex > maxIdx) {
            currentIndex = maxIdx;
        }
        if (currentIndex < 0) {
            currentIndex = 0;
        }

        const card = cards[0];
        const cardWidth = card.getBoundingClientRect().width;
        const style = window.getComputedStyle(track);
        const gap = parseFloat(style.gap) || (window.innerWidth <= 640 ? 16 : 20);
        const offset = currentIndex * (cardWidth + gap);

        track.style.transform = `translateX(-${offset}px)`;

        if (prevBtn) prevBtn.disabled = currentIndex <= 0;
        if (nextBtn) nextBtn.disabled = currentIndex >= maxIdx;

        if (dotsContainer) {
            const dots = dotsContainer.querySelectorAll('.route-carousel-dot');
            dots.forEach((dot, idx) => {
                dot.classList.toggle('active', idx === currentIndex);
            });
        }
    }

    function buildDots() {
        if (!dotsContainer) return;
        dotsContainer.innerHTML = '';
        const dotCount = getMaxIndex() + 1;
        for (let i = 0; i < dotCount; i++) {
            const dot = document.createElement('button');
            dot.className = 'route-carousel-dot' + (i === currentIndex ? ' active' : '');
            dot.setAttribute('type', 'button');
            dot.setAttribute('aria-label', `Slide ${i + 1}`);
            dot.addEventListener('click', () => {
                currentIndex = i;
                updateCarousel();
            });
            dotsContainer.appendChild(dot);
        }
    }

    if (prevBtn) {
        prevBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (currentIndex > 0) {
                currentIndex--;
                updateCarousel();
            }
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (currentIndex < getMaxIndex()) {
                currentIndex++;
                updateCarousel();
            }
        });
    }

    // Touch Swipe Handling on Mobile & Tablet
    let startX = 0;
    let startY = 0;
    let isTrackingTouch = false;

    track.addEventListener('touchstart', (e) => {
        if (e.touches.length === 1) {
            startX = e.touches[0].clientX;
            startY = e.touches[0].clientY;
            isTrackingTouch = true;
        }
    }, { passive: true });

    track.addEventListener('touchmove', (e) => {
        if (!isTrackingTouch) return;
    }, { passive: true });

    track.addEventListener('touchend', (e) => {
        if (!isTrackingTouch) return;
        isTrackingTouch = false;

        const endX = e.changedTouches[0].clientX;
        const endY = e.changedTouches[0].clientY;
        const diffX = startX - endX;
        const diffY = startY - endY;

        // Ensure user intended horizontal swipe (horizontal movement > vertical movement)
        if (Math.abs(diffX) > 35 && Math.abs(diffX) > Math.abs(diffY)) {
            if (diffX > 0) {
                // Swiped Left -> Next Card
                if (currentIndex < getMaxIndex()) {
                    currentIndex++;
                    updateCarousel();
                }
            } else {
                // Swiped Right -> Previous Card
                if (currentIndex > 0) {
                    currentIndex--;
                    updateCarousel();
                }
            }
        }
    }, { passive: true });

    window.addEventListener('resize', () => {
        buildDots();
        updateCarousel();
    });

    buildDots();
    updateCarousel();
}

function initSmoothAnchors() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const targetId = this.getAttribute('href');
            if (targetId === '#' || targetId === '') return;
            const targetEl = document.querySelector(targetId);
            if (targetEl) {
                e.preventDefault();
                targetEl.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}
