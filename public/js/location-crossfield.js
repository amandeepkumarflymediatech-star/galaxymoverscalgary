document.addEventListener("DOMContentLoaded", function () {

    const track = document.getElementById("cfTrack");
    const slides = document.querySelectorAll(".cf-slide");
    const dots = document.querySelectorAll(".cf-dot");
    const prev = document.getElementById("cfPrev");
    const next = document.getElementById("cfNext");

    if (!track || slides.length === 0) {
        return;
    }

    let current = 0;
    let timer;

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

    function startAutoPlay() {

        clearInterval(timer);

        timer = setInterval(function () {

            showSlide(current + 1);

        }, 5000);

    }

    next.addEventListener("click", function () {

        showSlide(current + 1);
        startAutoPlay();

    });

    prev.addEventListener("click", function () {

        showSlide(current - 1);
        startAutoPlay();

    });

    dots.forEach(function(dot) {

        dot.addEventListener("click", function() {

            showSlide(
                parseInt(
                    dot.getAttribute("data-slide")
                )
            );

            startAutoPlay();

        });

    });

    startAutoPlay();

});
