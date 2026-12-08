/* =========================================================
   FAQ
========================================================= */

(function () {

    const faqItems =
        document.querySelectorAll(".ct-faq-item");

    faqItems.forEach(function (item) {

        const question =
            item.querySelector(".ct-faq-question");

        const answer =
            item.querySelector(".ct-faq-answer");


        question.addEventListener("click", function () {

            const isActive =
                item.classList.contains("active");


            faqItems.forEach(function (otherItem) {

                otherItem.classList.remove("active");

                const otherAnswer =
                    otherItem.querySelector(".ct-faq-answer");

                otherAnswer.style.maxHeight = null;

            });


            if (!isActive) {

                item.classList.add("active");

                answer.style.maxHeight =
                    answer.scrollHeight + "px";

            }

        });

    });

})();


/* =========================================================
   PROJECT CAROUSEL
========================================================= */

(function () {

    const carousel =
        document.getElementById("ctCarousel");

    const slides =
        document.getElementById("ctSlides");

    const prev =
        document.getElementById("ctPrev");

    const next =
        document.getElementById("ctNext");

    const dots =
        document.querySelectorAll(".ct-dot");


    if (!carousel || !slides) {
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
            nextSlide,
            4500
        );

    }


    next.addEventListener(
        "click",
        function () {

            nextSlide();
            startAutoPlay();

        }
    );


    prev.addEventListener(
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

                current = index;

                updateSlider();
                startAutoPlay();

            }
        );

    });


    /* Pause when mouse is over carousel */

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


    /* Touch swipe */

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


            const distance =
                touchStartX - touchEndX;


            if (Math.abs(distance) > 50) {

                if (distance > 0) {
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
