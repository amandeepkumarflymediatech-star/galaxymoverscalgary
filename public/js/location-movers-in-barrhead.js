document.addEventListener("DOMContentLoaded", function () {

    const track = document.getElementById("bhCarouselTrack");
    const slides = document.querySelectorAll(".bh-carousel-slide");
    const dots = document.querySelectorAll(".bh-dot");
    const prev = document.getElementById("bhPrev");
    const next = document.getElementById("bhNext");

    if (!track || slides.length === 0) {
        return;
    }

    let current = 0;
    let autoplay;

    function showSlide(index) {

        if (index >= slides.length) {
            current = 0;
        } else if (index < 0) {
            current = slides.length - 1;
        } else {
            current = index;
        }

        track.style.transform =
            "translateX(-" + (current * 100) + "%)";

        dots.forEach(function(dot, i) {

            dot.classList.toggle(
                "active",
                i === current
            );

        });
    }

    function startAutoplay() {

        clearInterval(autoplay);

        autoplay = setInterval(function () {

            showSlide(current + 1);

        }, 5000);

    }

    next.addEventListener("click", function () {

        showSlide(current + 1);
        startAutoplay();

    });

    prev.addEventListener("click", function () {

        showSlide(current - 1);
        startAutoplay();

    });

    dots.forEach(function(dot) {

        dot.addEventListener("click", function () {

            const slideNumber =
                parseInt(
                    dot.getAttribute("data-slide"),
                    10
                );

            showSlide(slideNumber);
            startAutoplay();

        });

    });

    startAutoplay();

});
