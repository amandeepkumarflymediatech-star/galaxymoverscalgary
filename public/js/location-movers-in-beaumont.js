(function () {

    const track = document.getElementById("bmBeaumontTrack");
    const next = document.getElementById("bmBeaumontNext");
    const prev = document.getElementById("bmBeaumontPrev");
    const dots = document.querySelectorAll(".bm-gallery-dot");

    if (!track || !next || !prev) return;

    let currentSlide = 0;
    const totalSlides = 4;
    let autoPlay;

    function showSlide(index) {

        if (index < 0) {
            index = totalSlides - 1;
        }

        if (index >= totalSlides) {
            index = 0;
        }

        currentSlide = index;

        track.style.transform =
            "translateX(-" + (currentSlide * 100) + "%)";

        dots.forEach(function (dot, i) {

            dot.classList.toggle(
                "active",
                i === currentSlide
            );

        });
    }


    next.addEventListener("click", function () {

        showSlide(currentSlide + 1);
        restartAutoPlay();

    });


    prev.addEventListener("click", function () {

        showSlide(currentSlide - 1);
        restartAutoPlay();

    });


    dots.forEach(function (dot) {

        dot.addEventListener("click", function () {

            showSlide(
                parseInt(dot.getAttribute("data-slide"), 10)
            );

            restartAutoPlay();

        });

    });


    function startAutoPlay() {

        autoPlay = setInterval(function () {

            showSlide(currentSlide + 1);

        }, 5000);

    }


    function restartAutoPlay() {

        clearInterval(autoPlay);
        startAutoPlay();

    }


    startAutoPlay();

})();
