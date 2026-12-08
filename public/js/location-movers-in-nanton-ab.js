(function(){

  const page = document.querySelector(".nanton-page");

  if(!page) return;

  const track = page.querySelector(".nanton-track");
  const slides = page.querySelectorAll(".nanton-slide");
  const dots = page.querySelectorAll(".nanton-dot");
  const prev = page.querySelector(".nanton-prev");
  const next = page.querySelector(".nanton-next");
  const slider = page.querySelector(".nanton-slider");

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

  function goNext(){

    current++;

    if(current >= slides.length){
      current = 0;
    }

    updateSlider();

  }

  function goPrev(){

    current--;

    if(current < 0){
      current = slides.length - 1;
    }

    updateSlider();

  }

  function startAutoplay(){

    clearInterval(autoplay);

    autoplay = setInterval(
      goNext,
      4500
    );

  }

  next.addEventListener(
    "click",
    function(){

      goNext();
      startAutoplay();

    }
  );

  prev.addEventListener(
    "click",
    function(){

      goPrev();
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


  /* MOBILE SWIPE */

  let startX = 0;
  let endX = 0;

  slider.addEventListener(
    "touchstart",
    function(e){

      startX = e.touches[0].clientX;

    },
    {passive:true}
  );

  slider.addEventListener(
    "touchend",
    function(e){

      endX = e.changedTouches[0].clientX;

      const distance = endX - startX;

      if(Math.abs(distance) > 50){

        if(distance < 0){
          goNext();
        }else{
          goPrev();
        }

        startAutoplay();

      }

    },
    {passive:true}
  );


  startAutoplay();

})();
