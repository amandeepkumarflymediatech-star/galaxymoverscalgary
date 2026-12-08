(function () {

    const track = document.getElementById('reddeerTrack');
    const prev = document.getElementById('reddeerPrev');
    const next = document.getElementById('reddeerNext');
    const dots = document.querySelectorAll('.reddeer-dot');

    if (!track || !prev || !next) {
        return;
    }

    let currentSlide = 0;
    const totalSlides = 4;
    let autoPlay;

    function showRedDeerSlide(index) {

        if (index < 0) {
            index = totalSlides - 1;
        }

        if (index >= totalSlides) {
            index = 0;
        }

        currentSlide = index;

        track.style.transform =
            'translateX(-' + (currentSlide * 100) + '%)';

        dots.forEach(function (dot, i) {
            dot.classList.toggle(
                'active',
                i === currentSlide
            );
        });
    }

    function startRedDeerAutoplay() {

        clearInterval(autoPlay);

        autoPlay = setInterval(function () {
            showRedDeerSlide(currentSlide + 1);
        }, 5000);
    }

    prev.addEventListener('click', function () {
        showRedDeerSlide(currentSlide - 1);
        startRedDeerAutoplay();
    });

    next.addEventListener('click', function () {
        showRedDeerSlide(currentSlide + 1);
        startRedDeerAutoplay();
    });

    dots.forEach(function (dot) {

        dot.addEventListener('click', function () {

            const slideNumber =
                parseInt(dot.getAttribute('data-slide'), 10);

            showRedDeerSlide(slideNumber);
            startRedDeerAutoplay();

        });

    });

    startRedDeerAutoplay();

})();
