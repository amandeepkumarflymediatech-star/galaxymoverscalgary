document.addEventListener("DOMContentLoaded", function () {

    const track =
        document.getElementById("coaldaleCarouselTrack");

    const next =
        document.getElementById("coaldaleNext");

    const prev =
        document.getElementById("coaldalePrev");

    const dots =
        document.querySelectorAll(".coaldale-dot");

    if (!track || !next || !prev) {
        return;
    }

    const totalSlides = 4;

    let currentSlide = 0;

    let autoplay;


    function updateCarousel() {

        track.style.transform =
            "translateX(-" +
            (currentSlide * 100) +
            "%)";

        dots.forEach(function(dot, index) {

            if (index === currentSlide) {

                dot.classList.add("active");

            } else {

                dot.classList.remove("active");

            }

        });

    }


    function goNext() {

        currentSlide++;

        if (currentSlide >= totalSlides) {

            currentSlide = 0;

        }

        updateCarousel();

    }


    function goPrevious() {

        currentSlide--;

        if (currentSlide < 0) {

            currentSlide = totalSlides - 1;

        }

        updateCarousel();

    }


    next.addEventListener("click", function() {

        goNext();

        restartAutoplay();

    });


    prev.addEventListener("click", function() {

        goPrevious();

        restartAutoplay();

    });


    dots.forEach(function(dot) {

        dot.addEventListener("click", function() {

            currentSlide =
                parseInt(
                    this.getAttribute("data-slide"),
                    10
                );

            updateCarousel();

            restartAutoplay();

        });

    });


    function startAutoplay() {

        autoplay = setInterval(function() {

            goNext();

        }, 5000);

    }


    function restartAutoplay() {

        clearInterval(autoplay);

        startAutoplay();

    }


    startAutoplay();

});
