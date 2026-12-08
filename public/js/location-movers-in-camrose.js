/* =========================================================
   CAMROSE PROJECT CAROUSEL
   ========================================================= */

document.addEventListener("DOMContentLoaded", function () {

    const track =
        document.getElementById("camCarouselTrack");

    const prev =
        document.getElementById("camCarouselPrev");

    const next =
        document.getElementById("camCarouselNext");

    const dots =
        document.querySelectorAll(".cam-dot");

    if (!track || !prev || !next) {
        return;
    }

    const totalSlides = 4;

    let currentSlide = 0;

    let autoPlay;


    function updateCarousel() {

        track.style.transform =
            "translateX(-" +
            (currentSlide * 100) +
            "%)";


        dots.forEach(function (dot, index) {

            if (index === currentSlide) {
                dot.classList.add("active");
            } else {
                dot.classList.remove("active");
            }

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


    next.addEventListener("click", function () {

        nextSlide();

        restartAutoPlay();

    });


    prev.addEventListener("click", function () {

        previousSlide();

        restartAutoPlay();

    });


    dots.forEach(function (dot) {

        dot.addEventListener("click", function () {

            currentSlide =
                parseInt(
                    this.getAttribute("data-slide"),
                    10
                );

            updateCarousel();

            restartAutoPlay();

        });

    });


    function startAutoPlay() {

        autoPlay = setInterval(function () {

            nextSlide();

        }, 5000);

    }


    function restartAutoPlay() {

        clearInterval(autoPlay);

        startAutoPlay();

    }


    startAutoPlay();

});
