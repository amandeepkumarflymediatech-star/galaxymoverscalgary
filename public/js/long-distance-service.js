document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-service-carousel]').forEach((carousel) => {
        const slides = [...carousel.querySelectorAll('.service-slide')];
        const dots = [...carousel.querySelectorAll('.service-carousel-dot')];
        const previousButton = carousel.querySelector('[data-carousel-prev]');
        const nextButton = carousel.querySelector('[data-carousel-next]');

        if (!slides.length) return;

        let currentIndex = 0;
        let timer;
        let touchStartX = 0;

        const showSlide = (index) => {
            currentIndex = (index + slides.length) % slides.length;

            slides.forEach((slide, slideIndex) => {
                const active = slideIndex === currentIndex;
                slide.classList.toggle('active', active);
                slide.setAttribute('aria-hidden', active ? 'false' : 'true');
            });

            dots.forEach((dot, dotIndex) => {
                const active = dotIndex === currentIndex;
                dot.classList.toggle('active', active);
                dot.setAttribute('aria-current', active ? 'true' : 'false');
            });
        };

        const startTimer = () => {
            clearInterval(timer);
            if (slides.length > 1) {
                timer = setInterval(() => showSlide(currentIndex + 1), 5000);
            }
        };

        const moveTo = (index) => {
            showSlide(index);
            startTimer();
        };

        previousButton?.addEventListener('click', () => moveTo(currentIndex - 1));
        nextButton?.addEventListener('click', () => moveTo(currentIndex + 1));
        dots.forEach((dot, index) => dot.addEventListener('click', () => moveTo(index)));

        carousel.addEventListener('mouseenter', () => clearInterval(timer));
        carousel.addEventListener('mouseleave', startTimer);
        carousel.addEventListener('focusin', () => clearInterval(timer));
        carousel.addEventListener('focusout', startTimer);
        carousel.addEventListener('touchstart', (event) => {
            touchStartX = event.touches[0]?.clientX ?? 0;
        }, { passive: true });
        carousel.addEventListener('touchend', (event) => {
            const touchEndX = event.changedTouches[0]?.clientX ?? touchStartX;
            const difference = touchStartX - touchEndX;
            if (difference > 50) moveTo(currentIndex + 1);
            if (difference < -50) moveTo(currentIndex - 1);
        }, { passive: true });

        showSlide(0);
        startTimer();
    });
});