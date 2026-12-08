(function () {

    const carousel = document.getElementById("lhProjectCarousel");

    if (!carousel) {
        return;
    }

    const slides = carousel.querySelectorAll(".lh-project-slide");
    const dots = carousel.querySelectorAll(".lh-project-dot");

    const prevButton =
        carousel.querySelector(".lh-project-prev");

    const nextButton =
        carousel.querySelector(".lh-project-next");

    let currentSlide = 0;
    let autoPlay;

    function showSlide(index) {

        if (index >= slides.length) {
            currentSlide = 0;
        }

        else if (index < 0) {
            currentSlide = slides.length - 1;
        }

        else {
            currentSlide = index;
        }

        slides.forEach(function (slide, i) {

            slide.classList.toggle(
                "active",
                i === currentSlide
            );

        });

        dots.forEach(function (dot, i) {

            dot.classList.toggle(
                "active",
                i === currentSlide
            );

        });

    }


    function nextSlide() {
        showSlide(currentSlide + 1);
    }


    function previousSlide() {
        showSlide(currentSlide - 1);
    }


    function startAutoPlay() {

        stopAutoPlay();

        autoPlay = setInterval(
            nextSlide,
            4500
        );

    }


    function stopAutoPlay() {

        if (autoPlay) {
            clearInterval(autoPlay);
        }

    }


    nextButton.addEventListener(
        "click",
        function () {

            nextSlide();
            startAutoPlay();

        }
    );


    prevButton.addEventListener(
        "click",
        function () {

            previousSlide();
            startAutoPlay();

        }
    );


    dots.forEach(function (dot, index) {

        dot.addEventListener(
            "click",
            function () {

                showSlide(index);
                startAutoPlay();

            }
        );

    });


    carousel.addEventListener(
        "mouseenter",
        stopAutoPlay
    );


    carousel.addEventListener(
        "mouseleave",
        startAutoPlay
    );


    /* =====================================================
       TOUCH SWIPE
       ===================================================== */

    let touchStartX = 0;
    let touchEndX = 0;

    carousel.addEventListener(
        "touchstart",
        function (event) {

            touchStartX =
                event.changedTouches[0].screenX;

            stopAutoPlay();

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
                }

                else {
                    previousSlide();
                }

            }

            startAutoPlay();

        },
        {
            passive: true
        }
    );


    showSlide(0);
    startAutoPlay();

})();
