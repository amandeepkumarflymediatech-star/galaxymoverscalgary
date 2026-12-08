(function(){

  /* =====================================================
     FAQ
  ===================================================== */

  const faqButtons = document.querySelectorAll(".sg-faq-question");

  faqButtons.forEach(function(button){

    button.addEventListener("click",function(){

      const currentItem = button.parentElement;

      document.querySelectorAll(".sg-faq-item").forEach(function(item){

        if(item !== currentItem){
          item.classList.remove("active");
        }

      });

      currentItem.classList.toggle("active");

    });

  });


  /* =====================================================
     PROJECT CAROUSEL
  ===================================================== */

  const track = document.getElementById("sgCarouselTrack");
  const prev = document.getElementById("sgPrev");
  const next = document.getElementById("sgNext");
  const dots = document.querySelectorAll(".sg-carousel-dot");
  const shell = document.querySelector(".sg-carousel-shell");

  if(!track || !prev || !next) return;

  const totalSlides = 4;
  let currentSlide = 0;
  let autoplayTimer;
  let touchStartX = 0;
  let touchEndX = 0;

  function updateCarousel(){

    track.style.transform =
      "translateX(-" + (currentSlide * 100) + "%)";

    dots.forEach(function(dot,index){

      dot.classList.toggle(
        "active",
        index === currentSlide
      );

    });

  }

  function goNext(){

    currentSlide++;

    if(currentSlide >= totalSlides){
      currentSlide = 0;
    }

    updateCarousel();

  }

  function goPrevious(){

    currentSlide--;

    if(currentSlide < 0){
      currentSlide = totalSlides - 1;
    }

    updateCarousel();

  }

  function startAutoplay(){

    clearInterval(autoplayTimer);

    autoplayTimer = setInterval(function(){

      goNext();

    },4500);

  }

  next.addEventListener("click",function(){

    goNext();
    startAutoplay();

  });

  prev.addEventListener("click",function(){

    goPrevious();
    startAutoplay();

  });


  dots.forEach(function(dot){

    dot.addEventListener("click",function(){

      currentSlide = parseInt(
        dot.getAttribute("data-slide"),
        10
      );

      updateCarousel();
      startAutoplay();

    });

  });


  /* Pause on hover */

  shell.addEventListener("mouseenter",function(){

    clearInterval(autoplayTimer);

  });

  shell.addEventListener("mouseleave",function(){

    startAutoplay();

  });


  /* Mobile touch swipe */

  shell.addEventListener("touchstart",function(event){

    touchStartX = event.changedTouches[0].screenX;

  },{passive:true});


  shell.addEventListener("touchend",function(event){

    touchEndX = event.changedTouches[0].screenX;

    const difference = touchStartX - touchEndX;

    if(Math.abs(difference) > 50){

      if(difference > 0){
        goNext();
      }else{
        goPrevious();
      }

      startAutoplay();

    }

  },{passive:true});


  updateCarousel();
  startAutoplay();

})();
