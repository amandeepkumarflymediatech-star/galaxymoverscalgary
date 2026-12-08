/* =========================================================
   CARSTAIRS FAQ / CAROUSEL SCRIPT
========================================================= */

(function () {

    const slides = document.getElementById("csSlides");
    const carousel = document.getElementById("csCarousel");
    const prev = document.getElementById("csPrev");
    const next = document.getElementById("csNext");
    const dots = document.querySelectorAll(".cs-dot");

    if (!slides || !carousel) {
        return;
    }

    const totalSlides = 4;
    let current = 0;
    let autoPlay;


    function updateSlider() {

        slides.style.transform =
            "translateX(-" + (current * 100) + "%)";

        dots.forEach(function (dot, index) {

            dot.classList.toggle(
                "active",
                index === current
            );

        });

    }


    function nextSlide() {

        current =
            (current + 1) % totalSlides;

        updateSlider();

    }


    function previousSlide() {

        current =
            (current - 1 + totalSlides) %
            totalSlides;

        updateSlider();

    }


    function startAutoPlay() {

        clearInterval(autoPlay);

        autoPlay = setInterval(
            function () {
                nextSlide();
            },
            4500
        );

    }


    prev.addEventListener(
        "click",
        function () {

            previousSlide();
            startAutoPlay();

        }
    );


    next.addEventListener(
        "click",
        function () {

            nextSlide();
            startAutoPlay();

        }
    );


    dots.forEach(function (dot, index) {

        dot.addEventListener(
            "click",
            function () {

                current = index;

                updateSlider();
                startAutoPlay();

            }
        );

    });


    /* Pause on hover */

    carousel.addEventListener(
        "mouseenter",
        function () {
            clearInterval(autoPlay);
        }
    );


    carousel.addEventListener(
        "mouseleave",
        function () {
            startAutoPlay();
        }
    );


    /* Mobile swipe */

    let touchStartX = 0;
    let touchEndX = 0;


    carousel.addEventListener(
        "touchstart",
        function (event) {

            touchStartX =
                event.changedTouches[0].screenX;

        },
        {
            passive: true
        }
    );


    carousel.addEventListener(
        "touchend",
        function (event) {

            touchEndX =
                event.changedTouches[0].screenX;

            const difference =
                touchStartX - touchEndX;


            if (Math.abs(difference) > 50) {

                if (difference > 0) {
                    nextSlide();
                } else {
                    previousSlide();
                }

                startAutoPlay();

            }

        },
        {
            passive: true
        }
    );


    updateSlider();
    startAutoPlay();

})();
