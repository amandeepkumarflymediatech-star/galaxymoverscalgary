document.addEventListener("DOMContentLoaded", function () {

    const track = document.getElementById("strathmoreTrack");
    const next = document.getElementById("strathmoreNext");
    const prev = document.getElementById("strathmorePrev");
    const dots = document.querySelectorAll(".strathmore-dot");

    if (!track || !next || !prev) {
        return;
    }

    let currentSlide = 0;
    const totalSlides = 4;
    let autoPlay;

    function updateStrathmoreSlider() {

        track.style.transform =
            "translateX(-" + (currentSlide * 100) + "%)";

        dots.forEach(function (dot, index) {

            dot.classList.toggle(
                "active",
                index === currentSlide
            );

        });
    }


    function nextStrathmoreSlide() {

        currentSlide++;

        if (currentSlide >= totalSlides) {
            currentSlide = 0;
        }

        updateStrathmoreSlider();
    }


    function previousStrathmoreSlide() {

        currentSlide--;

        if (currentSlide < 0) {
            currentSlide = totalSlides - 1;
        }

        updateStrathmoreSlider();
    }


    function startStrathmoreAutoplay() {

        clearInterval(autoPlay);

        autoPlay = setInterval(function () {
            nextStrathmoreSlide();
        }, 5000);

    }


    next.addEventListener("click", function () {

        nextStrathmoreSlide();
        startStrathmoreAutoplay();

    });


    prev.addEventListener("click", function () {

        previousStrathmoreSlide();
        startStrathmoreAutoplay();

    });


    dots.forEach(function (dot) {

        dot.addEventListener("click", function () {

            currentSlide = parseInt(
                this.getAttribute("data-slide"),
                10
            );

            updateStrathmoreSlider();
            startStrathmoreAutoplay();

        });

    });


    startStrathmoreAutoplay();

});
