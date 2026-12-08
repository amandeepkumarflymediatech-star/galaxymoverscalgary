(function(){

  const page = document.querySelector(".claresholm-page");

  if(!page) return;

  const track = page.querySelector(".claresholm-track");
  const slides = page.querySelectorAll(".claresholm-slide");
  const dots = page.querySelectorAll(".claresholm-dot");
  const prev = page.querySelector(".claresholm-prev");
  const next = page.querySelector(".claresholm-next");
  const slider = page.querySelector(".claresholm-slider");

  let current = 0;
  let autoplay;

  function updateSlider(){

    track.style.transform =
      "translateX(-" + (current * 100) + "%)";

    dots.forEach(function(dot,index){

      dot.classList.toggle(
        "active",
        index === current
      );

    });

  }

  function nextSlide(){

    current++;

    if(current >= slides.length){
      current = 0;
    }

    updateSlider();

  }

  function previousSlide(){

    current--;

    if(current < 0){
      current = slides.length - 1;
    }

    updateSlider();

  }

  function startAutoplay(){

    clearInterval(autoplay);

    autoplay = setInterval(
      nextSlide,
      4500
    );

  }


  next.addEventListener(
    "click",
    function(){

      nextSlide();
      startAutoplay();

    }
  );


  prev.addEventListener(
    "click",
    function(){

      previousSlide();
      startAutoplay();

    }
  );


  dots.forEach(function(dot,index){

    dot.addEventListener(
      "click",
      function(){

        current = index;

        updateSlider();
        startAutoplay();

      }
    );

  });


  /* PAUSE ON HOVER */

  slider.addEventListener(
    "mouseenter",
    function(){

      clearInterval(autoplay);

    }
  );


  slider.addEventListener(
    "mouseleave",
    function(){

      startAutoplay();

    }
  );


  /* MOBILE TOUCH SWIPE */

  let startX = 0;
  let endX = 0;

  slider.addEventListener(
    "touchstart",
    function(event){

      startX = event.touches[0].clientX;

    },
    {passive:true}
  );


  slider.addEventListener(
    "touchend",
    function(event){

      endX = event.changedTouches[0].clientX;

      const distance = endX - startX;

      if(Math.abs(distance) > 50){

        if(distance < 0){

          nextSlide();

        }else{

          previousSlide();

        }

        startAutoplay();

      }

    },
    {passive:true}
  );


  updateSlider();
  startAutoplay();

})();
