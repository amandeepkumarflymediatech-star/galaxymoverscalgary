(function(){

  const langdonPage = document.querySelector(".langdon-page");

  if(!langdonPage){
    return;
  }

  const langdonTrack =
    langdonPage.querySelector(".langdon-slider-track");

  const langdonSlides =
    langdonPage.querySelectorAll(".langdon-project-slide");

  const langdonDots =
    langdonPage.querySelectorAll(".langdon-slider-dot");

  const langdonNext =
    langdonPage.querySelector(".langdon-slider-next");

  const langdonPrev =
    langdonPage.querySelector(".langdon-slider-prev");

  const langdonWindow =
    langdonPage.querySelector(".langdon-slider-window");

  let langdonCurrent = 0;
  let langdonTimer;


  function langdonUpdateSlider(){

    langdonTrack.style.transform =
      "translateX(-" + (langdonCurrent * 100) + "%)";

    langdonDots.forEach(function(dot,index){

      dot.classList.toggle(
        "active",
        index === langdonCurrent
      );

    });

  }


  function langdonNextSlide(){

    langdonCurrent++;

    if(langdonCurrent >= langdonSlides.length){
      langdonCurrent = 0;
    }

    langdonUpdateSlider();

  }


  function langdonPreviousSlide(){

    langdonCurrent--;

    if(langdonCurrent < 0){
      langdonCurrent = langdonSlides.length - 1;
    }

    langdonUpdateSlider();

  }


  function langdonStartAutoplay(){

    clearInterval(langdonTimer);

    langdonTimer = setInterval(
      langdonNextSlide,
      4500
    );

  }


  langdonNext.addEventListener(
    "click",
    function(){

      langdonNextSlide();
      langdonStartAutoplay();

    }
  );


  langdonPrev.addEventListener(
    "click",
    function(){

      langdonPreviousSlide();
      langdonStartAutoplay();

    }
  );


  langdonDots.forEach(function(dot,index){

    dot.addEventListener(
      "click",
      function(){

        langdonCurrent = index;

        langdonUpdateSlider();
        langdonStartAutoplay();

      }
    );

  });


  /* PAUSE ON HOVER */

  langdonWindow.addEventListener(
    "mouseenter",
    function(){

      clearInterval(langdonTimer);

    }
  );


  langdonWindow.addEventListener(
    "mouseleave",
    function(){

      langdonStartAutoplay();

    }
  );


  /* MOBILE SWIPE */

  let langdonStartX = 0;
  let langdonEndX = 0;


  langdonWindow.addEventListener(
    "touchstart",
    function(event){

      langdonStartX =
        event.touches[0].clientX;

    },
    {passive:true}
  );


  langdonWindow.addEventListener(
    "touchend",
    function(event){

      langdonEndX =
        event.changedTouches[0].clientX;

      const langdonDistance =
        langdonEndX - langdonStartX;

      if(Math.abs(langdonDistance) > 50){

        if(langdonDistance < 0){

          langdonNextSlide();

        }else{

          langdonPreviousSlide();

        }

        langdonStartAutoplay();

      }

    },
    {passive:true}
  );


  langdonUpdateSlider();
  langdonStartAutoplay();

})();
