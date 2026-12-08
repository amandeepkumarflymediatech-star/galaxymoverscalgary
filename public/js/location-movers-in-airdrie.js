(function () {

    /* ==========================================
       FAQ ACCORDION
       ========================================== */

    const airdrieFaqs = document.querySelectorAll('.airdrie-faq-row');

    airdrieFaqs.forEach(function (item) {

        const button = item.querySelector('.airdrie-faq-button');
        const answer = item.querySelector('.airdrie-faq-answer');

        button.addEventListener('click', function () {

            airdrieFaqs.forEach(function (other) {

                if (other !== item) {
                    other.classList.remove('active');

                    const otherAnswer =
                        other.querySelector('.airdrie-faq-answer');

                    otherAnswer.style.maxHeight = null;
                }

            });

            item.classList.toggle('active');

            if (item.classList.contains('active')) {
                answer.style.maxHeight = answer.scrollHeight + 'px';
            } else {
                answer.style.maxHeight = null;
            }

        });

    });


    /* ==========================================
       PROJECT CAROUSEL
       ========================================== */

    const airdrieGallery =
        document.querySelector('[data-airdrie-gallery]');

    if (!airdrieGallery) return;

    const airdrieTrack =
        airdrieGallery.querySelector('.airdrie-gallery-track');

    const airdrieSlides =
        airdrieGallery.querySelectorAll('.airdrie-gallery-slide');

    const airdrieDots =
        airdrieGallery.querySelectorAll('.airdrie-gallery-dot');

    const airdriePrev =
        airdrieGallery.querySelector('.airdrie-gallery-left');

    const airdrieNext =
        airdrieGallery.querySelector('.airdrie-gallery-right');

    let airdrieCurrent = 0;
    let airdrieTimer;


    function airdrieShowSlide(index) {

        if (index < 0) {
            airdrieCurrent = airdrieSlides.length - 1;
        } else if (index >= airdrieSlides.length) {
            airdrieCurrent = 0;
        } else {
            airdrieCurrent = index;
        }

        airdrieTrack.style.transform =
            'translateX(-' + (airdrieCurrent * 100) + '%)';

        airdrieDots.forEach(function (dot, index) {

            dot.classList.toggle(
                'active',
                index === airdrieCurrent
            );

        });

    }


    function airdrieStartAutoplay() {

        clearInterval(airdrieTimer);

        airdrieTimer = setInterval(function () {

            airdrieShowSlide(airdrieCurrent + 1);

        }, 4500);

    }


    airdriePrev.addEventListener('click', function () {

        airdrieShowSlide(airdrieCurrent - 1);
        airdrieStartAutoplay();

    });


    airdrieNext.addEventListener('click', function () {

        airdrieShowSlide(airdrieCurrent + 1);
        airdrieStartAutoplay();

    });


    airdrieDots.forEach(function (dot, index) {

        dot.addEventListener('click', function () {

            airdrieShowSlide(index);
            airdrieStartAutoplay();

        });

    });


    /* Pause while mouse is over gallery */

    airdrieGallery.addEventListener('mouseenter', function () {

        clearInterval(airdrieTimer);

    });


    airdrieGallery.addEventListener('mouseleave', function () {

        airdrieStartAutoplay();

    });


    /* ==========================================
       MOBILE TOUCH SWIPE
       ========================================== */

    let airdrieTouchStart = 0;
    let airdrieTouchEnd = 0;

    airdrieGallery.addEventListener(
        'touchstart',
        function (event) {

            airdrieTouchStart =
                event.changedTouches[0].screenX;

            clearInterval(airdrieTimer);

        },
        { passive: true }
    );


    airdrieGallery.addEventListener(
        'touchend',
        function (event) {

            airdrieTouchEnd =
                event.changedTouches[0].screenX;

            const airdrieDistance =
                airdrieTouchEnd - airdrieTouchStart;

            if (Math.abs(airdrieDistance) > 50) {

                if (airdrieDistance < 0) {
                    airdrieShowSlide(airdrieCurrent + 1);
                } else {
                    airdrieShowSlide(airdrieCurrent - 1);
                }

            }

            airdrieStartAutoplay();

        },
        { passive: true }
    );


    airdrieStartAutoplay();

})();
