(function () {
    /* FAQ Accordion */
    const faqItems = document.querySelectorAll('.leduc-faq-item');

    faqItems.forEach(function (item) {
        const button = item.querySelector('.leduc-faq-question');
        const answer = item.querySelector('.leduc-faq-answer');

        button.addEventListener('click', function () {

            faqItems.forEach(function (otherItem) {
                if (otherItem !== item) {
                    otherItem.classList.remove('active');
                    otherItem.querySelector('.leduc-faq-answer').style.maxHeight = null;
                }
            });

            item.classList.toggle('active');

            if (item.classList.contains('active')) {
                answer.style.maxHeight = answer.scrollHeight + 'px';
            } else {
                answer.style.maxHeight = null;
            }
        });
    });


    /* Project Carousel */
    const gallery = document.querySelector('[data-leduc-gallery]');

    if (!gallery) return;

    const track = gallery.querySelector('.leduc-gallery-track');
    const slides = gallery.querySelectorAll('.leduc-gallery-slide');
    const dots = gallery.querySelectorAll('.leduc-gallery-dot');
    const prev = gallery.querySelector('.leduc-gallery-prev');
    const next = gallery.querySelector('.leduc-gallery-next');

    let current = 0;
    let autoplay;

    function showSlide(index) {
        if (index < 0) {
            current = slides.length - 1;
        } else if (index >= slides.length) {
            current = 0;
        } else {
            current = index;
        }

        track.style.transform = 'translateX(-' + (current * 100) + '%)';

        dots.forEach(function (dot, i) {
            dot.classList.toggle('active', i === current);
        });
    }

    function startAutoplay() {
        clearInterval(autoplay);

        autoplay = setInterval(function () {
            showSlide(current + 1);
        }, 4500);
    }

    prev.addEventListener('click', function () {
        showSlide(current - 1);
        startAutoplay();
    });

    next.addEventListener('click', function () {
        showSlide(current + 1);
        startAutoplay();
    });

    dots.forEach(function (dot, index) {
        dot.addEventListener('click', function () {
            showSlide(index);
            startAutoplay();
        });
    });

    gallery.addEventListener('mouseenter', function () {
        clearInterval(autoplay);
    });

    gallery.addEventListener('mouseleave', function () {
        startAutoplay();
    });


    /* Mobile Touch Swipe */
    let touchStartX = 0;
    let touchEndX = 0;

    gallery.addEventListener('touchstart', function (event) {
        touchStartX = event.changedTouches[0].screenX;
        clearInterval(autoplay);
    }, { passive: true });

    gallery.addEventListener('touchend', function (event) {
        touchEndX = event.changedTouches[0].screenX;

        const distance = touchEndX - touchStartX;

        if (Math.abs(distance) > 50) {
            if (distance < 0) {
                showSlide(current + 1);
            } else {
                showSlide(current - 1);
            }
        }

        startAutoplay();
    }, { passive: true });

    startAutoplay();
})();
