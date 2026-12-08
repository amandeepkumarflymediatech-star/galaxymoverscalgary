document.addEventListener("DOMContentLoaded", function () {

    /* =========================================
       OKOTOKS GALLERY
    ========================================= */

    const gallery = document.getElementById("okotoksGallery");
    const slides = gallery ? gallery.querySelectorAll(".okt-gallery-slide") : [];
    const dots = document.querySelectorAll(".okt-gallery-dot");
    const prev = document.getElementById("oktGalleryPrev");
    const next = document.getElementById("oktGalleryNext");

    let currentSlide = 0;
    let galleryTimer;

    function showOkotoksSlide(index) {

        if (!slides.length) return;

        if (index >= slides.length) {
            currentSlide = 0;
        } else if (index < 0) {
            currentSlide = slides.length - 1;
        } else {
            currentSlide = index;
        }

        gallery.style.transform =
            "translateX(-" + (currentSlide * 100) + "%)";

        dots.forEach(function (dot, index) {
            dot.classList.toggle(
                "active",
                index === currentSlide
            );
        });
    }

    function startOkotoksAutoPlay() {
        galleryTimer = setInterval(function () {
            showOkotoksSlide(currentSlide + 1);
        }, 4500);
    }

    function resetOkotoksAutoPlay() {
        clearInterval(galleryTimer);
        startOkotoksAutoPlay();
    }

    if (gallery) {

        next.addEventListener("click", function () {
            showOkotoksSlide(currentSlide + 1);
            resetOkotoksAutoPlay();
        });

        prev.addEventListener("click", function () {
            showOkotoksSlide(currentSlide - 1);
            resetOkotoksAutoPlay();
        });

        dots.forEach(function (dot) {

            dot.addEventListener("click", function () {
                showOkotoksSlide(
                    parseInt(this.getAttribute("data-slide"))
                );

                resetOkotoksAutoPlay();
            });

        });

        startOkotoksAutoPlay();
    }


    /* =========================================
       OKOTOKS FAQ
    ========================================= */

    const faqItems = document.querySelectorAll(".okt-faq-item");

    faqItems.forEach(function (item) {

        const question = item.querySelector(".okt-faq-question");
        const icon = question.querySelector("span");

        question.addEventListener("click", function () {

            const alreadyOpen = item.classList.contains("active");

            faqItems.forEach(function (faq) {

                faq.classList.remove("active");

                const faqIcon =
                    faq.querySelector(".okt-faq-question span");

                if (faqIcon) {
                    faqIcon.textContent = "+";
                }

            });

            if (!alreadyOpen) {

                item.classList.add("active");

                icon.textContent = "−";

            }

        });

    });

});
