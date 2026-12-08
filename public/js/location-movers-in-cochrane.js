(function () {

    /* =========================
       FAQ ACCORDION
    ========================== */

    const crnFaqItems = document.querySelectorAll(".crn-faq-item");

    crnFaqItems.forEach(function (item) {

        const button = item.querySelector(".crn-faq-question");
        const answer = item.querySelector(".crn-faq-answer");

        if (item.classList.contains("active")) {
            answer.style.maxHeight = answer.scrollHeight + "px";
        }

        button.addEventListener("click", function () {

            const isActive = item.classList.contains("active");

            crnFaqItems.forEach(function (otherItem) {

                otherItem.classList.remove("active");

                const otherAnswer =
                    otherItem.querySelector(".crn-faq-answer");

                otherAnswer.style.maxHeight = null;
            });

            if (!isActive) {
                item.classList.add("active");
                answer.style.maxHeight = answer.scrollHeight + "px";
            }

        });

    });


    /* =========================
       PROJECT CAROUSEL
    ========================== */

    const crnTrack = document.getElementById("crnProjectTrack");
    const crnSlider = document.getElementById("crnProjectSlider");
    const crnSlides = document.querySelectorAll(".crn-project-slide");
    const crnDots = document.querySelectorAll(".crn-slider-dot");
    const crnPrev = document.querySelector(".crn-slider-prev");
    const crnNext = document.querySelector(".crn-slider-next");

    if (!crnTrack || !crnSlides.length) {
        return;
    }

    let crnCurrent = 0;
    let crnTimer;
    let crnStartX = 0;
    let crnEndX = 0;

    function crnGoToSlide(index) {

        if (index < 0) {
            index = crnSlides.length - 1;
        }

        if (index >= crnSlides.length) {
            index = 0;
        }

        crnCurrent = index;

        crnTrack.style.transform =
            "translateX(-" + (crnCurrent * 100) + "%)";

        crnDots.forEach(function (dot, dotIndex) {
            dot.classList.toggle(
                "active",
                dotIndex === crnCurrent
            );
        });
    }

    function crnNextSlide() {
        crnGoToSlide(crnCurrent + 1);
    }

    function crnPreviousSlide() {
        crnGoToSlide(crnCurrent - 1);
    }

    function crnStartAutoplay() {
        clearInterval(crnTimer);

        crnTimer = setInterval(function () {
            crnNextSlide();
        }, 4500);
    }

    function crnStopAutoplay() {
        clearInterval(crnTimer);
    }

    crnNext.addEventListener("click", function () {
        crnNextSlide();
        crnStartAutoplay();
    });

    crnPrev.addEventListener("click", function () {
        crnPreviousSlide();
        crnStartAutoplay();
    });

    crnDots.forEach(function (dot, index) {

        dot.addEventListener("click", function () {
            crnGoToSlide(index);
            crnStartAutoplay();
        });

    });

    crnSlider.addEventListener("mouseenter", crnStopAutoplay);
    crnSlider.addEventListener("mouseleave", crnStartAutoplay);

    /* Mobile touch swipe */

    crnSlider.addEventListener(
        "touchstart",
        function (event) {
            crnStartX = event.touches[0].clientX;
            crnStopAutoplay();
        },
        { passive: true }
    );

    crnSlider.addEventListener(
        "touchmove",
        function (event) {
            crnEndX = event.touches[0].clientX;
        },
        { passive: true }
    );

    crnSlider.addEventListener(
        "touchend",
        function () {

            const swipeDistance = crnStartX - crnEndX;

            if (Math.abs(swipeDistance) > 50) {

                if (swipeDistance > 0) {
                    crnNextSlide();
                } else {
                    crnPreviousSlide();
                }

            }

            crnStartAutoplay();
        }
    );

    crnStartAutoplay();

})();
