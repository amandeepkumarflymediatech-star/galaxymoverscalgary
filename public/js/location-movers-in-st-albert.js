document.addEventListener("DOMContentLoaded", function () {

    const track = document.getElementById("stalbertTrack");
    const slides = document.querySelectorAll(".stalbert-slide");
    const dots = document.querySelectorAll(".stalbert-dot");
    const nextBtn = document.getElementById("stalbertNext");
    const prevBtn = document.getElementById("stalbertPrev");

    let currentSlide = 0;
    let autoPlay;

    function showStAlbertSlide(index) {

        if (index >= slides.length) {
            currentSlide = 0;
        } else if (index < 0) {
            currentSlide = slides.length - 1;
        } else {
            currentSlide = index;
        }

        track.style.transform =
            "translateX(-" + (currentSlide * 100) + "%)";

        dots.forEach(function(dot, i) {
            dot.classList.toggle(
                "active",
                i === currentSlide
            );
        });
    }

    function nextStAlbertSlide() {
        showStAlbertSlide(currentSlide + 1);
    }

    function previousStAlbertSlide() {
        showStAlbertSlide(currentSlide - 1);
    }

    function startStAlbertAutoplay() {
        autoPlay = setInterval(function () {
            nextStAlbertSlide();
        }, 5000);
    }

    function resetStAlbertAutoplay() {
        clearInterval(autoPlay);
        startStAlbertAutoplay();
    }

    nextBtn.addEventListener("click", function () {
        nextStAlbertSlide();
        resetStAlbertAutoplay();
    });

    prevBtn.addEventListener("click", function () {
        previousStAlbertSlide();
        resetStAlbertAutoplay();
    });

    dots.forEach(function(dot) {

        dot.addEventListener("click", function () {

            const slideIndex =
                parseInt(dot.getAttribute("data-slide"));

            showStAlbertSlide(slideIndex);
            resetStAlbertAutoplay();

        });

    });

    showStAlbertSlide(0);
    startStAlbertAutoplay();

});
