(function(){

  const page = document.querySelector(".sylvanlake-page");

  if(!page) return;

  const track = page.querySelector(".sylvanlake-gallery-track");
  const slides = page.querySelectorAll(".sylvanlake-gallery-slide");
  const dots = page.querySelectorAll(".sylvanlake-gallery-dot");
  const prev = page.querySelector(".sylvanlake-gallery-prev");
  const next = page.querySelector(".sylvanlake-gallery-next");
  const windowBox = page.querySelector(".sylvanlake-gallery-window");

  let current = 0;
  let autoplay;

  function updateGallery(){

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

    updateGallery();

  }

  function previousSlide(){

    current--;

    if(current < 0){
      current = slides.length - 1;
    }

    updateGallery();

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

        updateGallery();
        startAutoplay();

      }
    );

  });


  /* PAUSE WHEN MOUSE IS OVER SLIDER */

  windowBox.addEventListener(
    "mouseenter",
    function(){

      clearInterval(autoplay);

    }
  );


  windowBox.addEventListener(
    "mouseleave",
    function(){

      startAutoplay();

    }
  );


  /* MOBILE SWIPE */

  let startX = 0;
  let endX = 0;

  windowBox.addEventListener(
    "touchstart",
    function(event){

      startX = event.touches[0].clientX;

    },
    {passive:true}
  );


  windowBox.addEventListener(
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


  updateGallery();
  startAutoplay();

})();
