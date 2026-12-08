document.addEventListener("DOMContentLoaded", function () {

    /* Edmonton Gallery Slider */
    const slider = document.getElementById("edmontonSlider");

    if (slider) {
        const track = slider.querySelector(".edm-slider-track");
        const slides = slider.querySelectorAll(".edm-slide");
        const dots = slider.querySelectorAll(".edm-dot");
        const prev = document.getElementById("edmPrev");
        const next = document.getElementById("edmNext");

        let current = 0;
        let autoPlay;

        function showSlide(index) {
            if (index >= slides.length) {
                current = 0;
            } else if (index < 0) {
                current = slides.length - 1;
            } else {
                current = index;
            }

            track.style.transform = "translateX(-" + (current * 100) + "%)";

            dots.forEach(function (dot, i) {
                dot.classList.toggle("active", i === current);
            });
        }

        function startAutoPlay() {
            autoPlay = setInterval(function () {
                showSlide(current + 1);
            }, 4500);
        }

        function resetAutoPlay() {
            clearInterval(autoPlay);
            startAutoPlay();
        }

        next.addEventListener("click", function () {
            showSlide(current + 1);
            resetAutoPlay();
        });

        prev.addEventListener("click", function () {
            showSlide(current - 1);
            resetAutoPlay();
        });

        dots.forEach(function (dot) {
            dot.addEventListener("click", function () {
                showSlide(parseInt(this.dataset.slide));
                resetAutoPlay();
            });
        });

        startAutoPlay();
    }


    /* FAQ */
    const faqItems = document.querySelectorAll(".edm-faq-item");

    faqItems.forEach(function (item) {

        const button = item.querySelector(".edm-faq-question");
        const icon = button.querySelector("span");

        button.addEventListener("click", function () {

            const isOpen = item.classList.contains("open");

            faqItems.forEach(function (faq) {
                faq.classList.remove("open");

                const faqIcon = faq.querySelector(".edm-faq-question span");

                if (faqIcon) {
                    faqIcon.textContent = "+";
                }
            });

            if (!isOpen) {
                item.classList.add("open");
                icon.textContent = "−";
            }

        });

    });

});
