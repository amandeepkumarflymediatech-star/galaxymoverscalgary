document.addEventListener("DOMContentLoaded", function(){

    /* =====================================================
       FAQ ACCORDION
       ===================================================== */

    const faqItems = document.querySelectorAll(".coal-faq-item");

    faqItems.forEach(function(item){

        const button = item.querySelector(".coal-faq-question");
        const answer = item.querySelector(".coal-faq-answer");

        button.addEventListener("click", function(){

            faqItems.forEach(function(other){

                if(other !== item){

                    other.classList.remove("active");

                    const otherAnswer =
                        other.querySelector(".coal-faq-answer");

                    otherAnswer.style.maxHeight = null;

                }

            });

            item.classList.toggle("active");

            if(item.classList.contains("active")){

                answer.style.maxHeight =
                    answer.scrollHeight + "px";

            }else{

                answer.style.maxHeight = null;

            }

        });

    });


    /* =====================================================
       PROJECT CAROUSEL
       ===================================================== */

    const track = document.querySelector(".coal-track");
    const slides = document.querySelectorAll(".coal-slide");
    const dots = document.querySelectorAll(".coal-dot");
    const prev = document.querySelector(".coal-prev");
    const next = document.querySelector(".coal-next");
    const carousel = document.querySelector(".coal-carousel");

    if(!track || !slides.length) return;

    let current = 0;
    let autoPlay;

    function showSlide(index){

        if(index < 0){
            current = slides.length - 1;
        }else if(index >= slides.length){
            current = 0;
        }else{
            current = index;
        }

        track.style.transform =
            "translateX(-" + (current * 100) + "%)";

        dots.forEach(function(dot, index){

            dot.classList.toggle(
                "active",
                index === current
            );

        });

    }

    function startAutoPlay(){

        clearInterval(autoPlay);

        autoPlay = setInterval(function(){

            showSlide(current + 1);

        },4500);

    }

    function stopAutoPlay(){

        clearInterval(autoPlay);

    }

    next.addEventListener("click", function(){

        showSlide(current + 1);
        startAutoPlay();

    });

    prev.addEventListener("click", function(){

        showSlide(current - 1);
        startAutoPlay();

    });

    dots.forEach(function(dot,index){

        dot.addEventListener("click", function(){

            showSlide(index);
            startAutoPlay();

        });

    });


    /* Pause on hover */

    carousel.addEventListener("mouseenter", stopAutoPlay);

    carousel.addEventListener("mouseleave", startAutoPlay);


    /* =====================================================
       MOBILE TOUCH SWIPE
       ===================================================== */

    let touchStartX = 0;
    let touchEndX = 0;

    carousel.addEventListener("touchstart", function(e){

        touchStartX = e.changedTouches[0].screenX;

    },{passive:true});

    carousel.addEventListener("touchend", function(e){

        touchEndX = e.changedTouches[0].screenX;

        const difference =
            touchStartX - touchEndX;

        if(Math.abs(difference) > 50){

            if(difference > 0){

                showSlide(current + 1);

            }else{

                showSlide(current - 1);

            }

            startAutoPlay();

        }

    },{passive:true});


    startAutoPlay();

});
