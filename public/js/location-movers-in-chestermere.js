document.addEventListener("DOMContentLoaded", function () {

    /* IMAGE SLIDER */

    const slides = document.getElementById("chmSlides");
    const dots = document.querySelectorAll(".chm-dot");
    const prev = document.getElementById("chmPrev");
    const next = document.getElementById("chmNext");

    let currentSlide = 0;
    const totalSlides = dots.length;

    function chmShowSlide(index) {

        if (index >= totalSlides) {
            currentSlide = 0;
        } else if (index < 0) {
            currentSlide = totalSlides - 1;
        } else {
            currentSlide = index;
        }

        slides.style.transform =
            "translateX(-" + (currentSlide * 100) + "%)";

        dots.forEach(function(dot, i) {

            dot.classList.toggle(
                "active",
                i === currentSlide
            );

        });
    }

    if (next) {

        next.addEventListener("click", function () {
            chmShowSlide(currentSlide + 1);
        });

    }

    if (prev) {

        prev.addEventListener("click", function () {
            chmShowSlide(currentSlide - 1);
        });

    }

    dots.forEach(function(dot) {

        dot.addEventListener("click", function() {

            chmShowSlide(
                parseInt(dot.getAttribute("data-slide"))
            );

        });

    });

    setInterval(function() {

        chmShowSlide(currentSlide + 1);

    }, 5000);


    /* FAQ */

    const faqCards =
        document.querySelectorAll(".chm-faq-card");

    faqCards.forEach(function(card) {

        const question =
            card.querySelector(".chm-faq-question");

        const answer =
            card.querySelector(".chm-faq-answer");

        question.addEventListener("click", function() {

            const isActive =
                card.classList.contains("active");

            faqCards.forEach(function(otherCard) {

                otherCard.classList.remove("active");

                const otherAnswer =
                    otherCard.querySelector(".chm-faq-answer");

                otherAnswer.style.maxHeight = null;

            });

            if (!isActive) {

                card.classList.add("active");

                answer.style.maxHeight =
                    answer.scrollHeight + "px";

            }

        });

    });

});
