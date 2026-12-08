/* =========================================================
   RED DEER PROJECT CAROUSEL
   ========================================================= */

(function () {

    const track = document.getElementById('rdCarouselTrack');
    const nextBtn = document.getElementById('rdNext');
    const prevBtn = document.getElementById('rdPrev');
    const dots = document.querySelectorAll('.rd-dot');

    if (!track) {
        return;
    }

    let currentSlide = 0;
    const totalSlides = 4;
    let autoPlay;

    function updateCarousel() {

        track.style.transform =
            'translateX(-' + (currentSlide * 100) + '%)';

        dots.forEach(function(dot, index) {

            dot.classList.toggle(
                'active',
                index === currentSlide
            );

        });

    }

    function nextSlide() {

        currentSlide++;

        if (currentSlide >= totalSlides) {
            currentSlide = 0;
        }

        updateCarousel();

    }

    function previousSlide() {

        currentSlide--;

        if (currentSlide < 0) {
            currentSlide = totalSlides - 1;
        }

        updateCarousel();

    }

    function startAutoPlay() {

        clearInterval(autoPlay);

        autoPlay = setInterval(function () {

            nextSlide();

        }, 5000);

    }

    if (nextBtn) {

        nextBtn.addEventListener('click', function () {

            nextSlide();
            startAutoPlay();

        });

    }

    if (prevBtn) {

        prevBtn.addEventListener('click', function () {

            previousSlide();
            startAutoPlay();

        });

    }

    dots.forEach(function(dot) {

        dot.addEventListener('click', function () {

            currentSlide =
                parseInt(
                    dot.getAttribute('data-slide'),
                    10
                );

            updateCarousel();
            startAutoPlay();

        });

    });

    startAutoPlay();

})();
