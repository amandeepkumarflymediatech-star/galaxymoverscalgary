document.addEventListener('DOMContentLoaded', () => {
    const page = document.querySelector('.cross-country-page');
    if (!page) return;

    const slides = [...page.querySelectorAll('.factory-slide')];
    const dots = [...page.querySelectorAll('.factory-dot')];
    const nextButton = page.querySelector('#factoryNext');
    const previousButton = page.querySelector('#factoryPrev');
    const carousel = page.querySelector('.factory-carousel');

    if (!slides.length) return;

    let currentSlide = 0;
    let autoPlay;

    const showSlide = (index) => {
        currentSlide = (index + slides.length) % slides.length;
        slides.forEach((slide, slideIndex) => {
            slide.classList.toggle('active', slideIndex === currentSlide);
        });
        dots.forEach((dot, dotIndex) => {
            const isActive = dotIndex === currentSlide;
            dot.classList.toggle('active', isActive);
            dot.setAttribute('aria-current', isActive ? 'true' : 'false');
        });
    };

    const startAutoPlay = () => {
        clearInterval(autoPlay);
        autoPlay = setInterval(() => showSlide(currentSlide + 1), 5000);
    };

    const moveTo = (index) => {
        showSlide(index);
        startAutoPlay();
    };

    nextButton?.addEventListener('click', () => moveTo(currentSlide + 1));
    previousButton?.addEventListener('click', () => moveTo(currentSlide - 1));
    dots.forEach((dot, index) => dot.addEventListener('click', () => moveTo(index)));

    let touchStartX = 0;
    carousel?.addEventListener('touchstart', (event) => {
        touchStartX = event.touches[0].clientX;
    }, { passive: true });

    carousel?.addEventListener('touchend', (event) => {
        const difference = touchStartX - event.changedTouches[0].clientX;
        if (difference > 50) moveTo(currentSlide + 1);
        if (difference < -50) moveTo(currentSlide - 1);
    }, { passive: true });

    showSlide(0);
    startAutoPlay();
});