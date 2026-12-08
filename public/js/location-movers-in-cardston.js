/* =========================================================
   FAQ ACCORDION
========================================================= */

(function () {

    const items =
        document.querySelectorAll(".cd-faq-item");

    items.forEach(function (item) {

        const button =
            item.querySelector(".cd-faq-question");

        const answer =
            item.querySelector(".cd-faq-answer");


        button.addEventListener("click", function () {

            const alreadyOpen =
                item.classList.contains("active");


            items.forEach(function (other) {

                other.classList.remove("active");

                const otherAnswer =
                    other.querySelector(".cd-faq-answer");

                otherAnswer.style.maxHeight = null;

            });


            if (!alreadyOpen) {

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
        document.getElementById("cdCarousel");

    const slides =
        document.getElementById("cdSlides");

    const prev =
        document.getElementById("cdPrev");

    const next =
        document.getElementById("cdNext");

    const dots =
        document.querySelectorAll(".cd-dot");


    if (!carousel || !slides) {
        return;
    }


    const total = 4;

    let current = 0;

    let autoplay;


    function update() {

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
            (current + 1) % total;

        update();

    }


    function prevSlide() {

        current =
            (current - 1 + total) % total;

        update();

    }


    function startAutoplay() {

        clearInterval(autoplay);

        autoplay =
            setInterval(nextSlide, 4500);

    }


    next.addEventListener(
        "click",
        function () {

            nextSlide();
            startAutoplay();

        }
    );


    prev.addEventListener(
        "click",
        function () {

            prevSlide();
            startAutoplay();

        }
    );


    dots.forEach(function (dot, index) {

        dot.addEventListener(
            "click",
            function () {

                current = index;

                update();
                startAutoplay();

            }
        );

    });


    /* Pause on hover */

    carousel.addEventListener(
        "mouseenter",
        function () {
            clearInterval(autoplay);
        }
    );


    carousel.addEventListener(
        "mouseleave",
        function () {
            startAutoplay();
        }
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
                    prevSlide();
                }

                startAutoplay();

            }

        },
        {
            passive: true
        }
    );


    update();

    startAutoplay();

})();
