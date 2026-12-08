(function () {

    /* =====================================================
       FAQ
    ===================================================== */

    const faqItems =
        document.querySelectorAll(".br-faq-item");

    faqItems.forEach(function (item) {

        const question =
            item.querySelector(".br-faq-question");

        question.addEventListener("click", function () {

            const currentlyOpen =
                item.classList.contains("active");

            faqItems.forEach(function (otherItem) {
                otherItem.classList.remove("active");
            });

            if (!currentlyOpen) {
                item.classList.add("active");
            }

        });

    });


    /* =====================================================
       CAROUSEL
    ===================================================== */

    const slides =
        document.getElementById("brSlides");

    const carousel =
        document.getElementById("brCarousel");

    const prev =
        document.getElementById("brPrev");

    const next =
        document.getElementById("brNext");

    const dots =
        document.querySelectorAll(".br-dot");

    if (!slides || !carousel) {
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

        autoPlay =
            setInterval(function () {

                nextSlide();

            }, 4500);

    }


    prev.addEventListener(
        "click",
        function () {

            previousSlide();
            startAutoPlay();

        }
    );


    next.addEventListener(
        "click",
        function () {

            nextSlide();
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


    /* =====================================================
       PAUSE ON HOVER
    ===================================================== */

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


    /* =====================================================
       MOBILE TOUCH SWIPE
    ===================================================== */

    let touchStartX = 0;
    let touchEndX = 0;


    carousel.addEventListener(
        "touchstart",
        function (event) {

            touchStartX =
                event.changedTouches[0].screenX;

        },
        { passive: true }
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

                } else {

                    previousSlide();

                }

                startAutoPlay();

            }

        },
        { passive: true }
    );


    updateSlider();
    startAutoPlay();

})();
