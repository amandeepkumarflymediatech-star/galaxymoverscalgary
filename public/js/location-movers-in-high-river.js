(function () {

    /* =====================================================
       FAQ ACCORDION
    ====================================================== */

    const hvrFaqRows =
        document.querySelectorAll(".hvr-faq-row");

    hvrFaqRows.forEach(function (row) {

        const trigger =
            row.querySelector(".hvr-faq-trigger");

        const response =
            row.querySelector(".hvr-faq-response");

        if (row.classList.contains("hvr-open")) {
            response.style.maxHeight =
                response.scrollHeight + "px";
        }

        trigger.addEventListener("click", function () {

            const alreadyOpen =
                row.classList.contains("hvr-open");

            hvrFaqRows.forEach(function (otherRow) {

                otherRow.classList.remove("hvr-open");

                const otherResponse =
                    otherRow.querySelector(".hvr-faq-response");

                otherResponse.style.maxHeight = null;

            });

            if (!alreadyOpen) {

                row.classList.add("hvr-open");

                response.style.maxHeight =
                    response.scrollHeight + "px";

            }

        });

    });


    /* =====================================================
       PROJECT CAROUSEL
    ====================================================== */

    const hvrTrack =
        document.getElementById("hvrGalleryTrack");

    const hvrGallery =
        document.getElementById("hvrGallery");

    const hvrSlides =
        document.querySelectorAll(".hvr-gallery-item");

    const hvrDots =
        document.querySelectorAll(".hvr-gallery-dot");

    const hvrPrev =
        document.querySelector(".hvr-gallery-prev");

    const hvrNext =
        document.querySelector(".hvr-gallery-next");


    if (!hvrTrack || !hvrSlides.length) {
        return;
    }


    let hvrCurrent = 0;
    let hvrTimer;

    let hvrTouchStart = 0;
    let hvrTouchEnd = 0;


    function hvrGoTo(index) {

        if (index < 0) {
            index = hvrSlides.length - 1;
        }

        if (index >= hvrSlides.length) {
            index = 0;
        }

        hvrCurrent = index;

        hvrTrack.style.transform =
            "translateX(-" + (index * 100) + "%)";


        hvrDots.forEach(function (dot, dotIndex) {

            dot.classList.toggle(
                "hvr-selected",
                dotIndex === hvrCurrent
            );

        });

    }


    function hvrNextSlide() {
        hvrGoTo(hvrCurrent + 1);
    }


    function hvrPreviousSlide() {
        hvrGoTo(hvrCurrent - 1);
    }


    function hvrStartAutoplay() {

        clearInterval(hvrTimer);

        hvrTimer = setInterval(
            hvrNextSlide,
            4500
        );

    }


    function hvrStopAutoplay() {
        clearInterval(hvrTimer);
    }


    hvrNext.addEventListener(
        "click",
        function () {

            hvrNextSlide();
            hvrStartAutoplay();

        }
    );


    hvrPrev.addEventListener(
        "click",
        function () {

            hvrPreviousSlide();
            hvrStartAutoplay();

        }
    );


    hvrDots.forEach(function (dot, index) {

        dot.addEventListener(
            "click",
            function () {

                hvrGoTo(index);
                hvrStartAutoplay();

            }
        );

    });


    /* Pause while mouse is over carousel */

    hvrGallery.addEventListener(
        "mouseenter",
        hvrStopAutoplay
    );

    hvrGallery.addEventListener(
        "mouseleave",
        hvrStartAutoplay
    );


    /* =====================================================
       MOBILE SWIPE
    ====================================================== */

    hvrGallery.addEventListener(
        "touchstart",
        function (event) {

            hvrTouchStart =
                event.touches[0].clientX;

            hvrStopAutoplay();

        },
        { passive: true }
    );


    hvrGallery.addEventListener(
        "touchmove",
        function (event) {

            hvrTouchEnd =
                event.touches[0].clientX;

        },
        { passive: true }
    );


    hvrGallery.addEventListener(
        "touchend",
        function () {

            const distance =
                hvrTouchStart - hvrTouchEnd;


            if (Math.abs(distance) > 50) {

                if (distance > 0) {
                    hvrNextSlide();
                } else {
                    hvrPreviousSlide();
                }

            }

            hvrStartAutoplay();

        }
    );


    /* Start carousel */

    hvrStartAutoplay();

})();
