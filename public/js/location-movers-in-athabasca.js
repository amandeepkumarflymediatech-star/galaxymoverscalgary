(function(){

  /* =====================================================
     ATHABASCA FAQ
  ====================================================== */

  const athPage =
    document.querySelector(".ath-page");

  if(!athPage){
    return;
  }


  const athFaqItems =
    athPage.querySelectorAll(".ath-faq-item");


  athFaqItems.forEach(function(item){

    const button =
      item.querySelector(".ath-faq-question");

    const answer =
      item.querySelector(".ath-faq-answer");


    button.addEventListener("click",function(){

      const isOpen =
        item.classList.contains("active");


      athFaqItems.forEach(function(otherItem){

        otherItem.classList.remove("active");

        const otherAnswer =
          otherItem.querySelector(".ath-faq-answer");

        otherAnswer.style.maxHeight = null;

      });


      if(!isOpen){

        item.classList.add("active");

        answer.style.maxHeight =
          answer.scrollHeight + "px";

      }

    });

  });


  /* =====================================================
     ATHABASCA PROJECT SLIDER
  ====================================================== */

  const athTrack =
    athPage.querySelector(".ath-project-track");

  const athSlides =
    athPage.querySelectorAll(".ath-project-slide");

  const athDots =
    athPage.querySelectorAll(".ath-project-dot");

  const athNext =
    athPage.querySelector(".ath-project-next");

  const athPrev =
    athPage.querySelector(".ath-project-prev");

  const athWindow =
    athPage.querySelector(".ath-project-window");


  let athCurrent = 0;
  let athTimer;


  function athUpdateSlider(){

    athTrack.style.transform =
      "translateX(-" +
      (athCurrent * 100) +
      "%)";


    athDots.forEach(function(dot,index){

      dot.classList.toggle(
        "active",
        index === athCurrent
      );

    });

  }


  function athNextSlide(){

    athCurrent++;

    if(
      athCurrent >= athSlides.length
    ){
      athCurrent = 0;
    }

    athUpdateSlider();

  }


  function athPrevSlide(){

    athCurrent--;

    if(athCurrent < 0){
      athCurrent =
        athSlides.length - 1;
    }

    athUpdateSlider();

  }


  function athStartAutoplay(){

    clearInterval(athTimer);

    athTimer =
      setInterval(
        athNextSlide,
        4500
      );

  }


  athNext.addEventListener(
    "click",
    function(){

      athNextSlide();
      athStartAutoplay();

    }
  );


  athPrev.addEventListener(
    "click",
    function(){

      athPrevSlide();
      athStartAutoplay();

    }
  );


  athDots.forEach(function(dot,index){

    dot.addEventListener(
      "click",
      function(){

        athCurrent = index;

        athUpdateSlider();
        athStartAutoplay();

      }
    );

  });


  /* =====================================================
     PAUSE ON HOVER
  ====================================================== */

  athWindow.addEventListener(
    "mouseenter",
    function(){

      clearInterval(athTimer);

    }
  );


  athWindow.addEventListener(
    "mouseleave",
    function(){

      athStartAutoplay();

    }
  );


  /* =====================================================
     MOBILE SWIPE
  ====================================================== */

  let athTouchStart = 0;
  let athTouchEnd = 0;


  athWindow.addEventListener(
    "touchstart",
    function(event){

      athTouchStart =
        event.touches[0].clientX;

    },
    {passive:true}
  );


  athWindow.addEventListener(
    "touchend",
    function(event){

      athTouchEnd =
        event.changedTouches[0].clientX;


      const distance =
        athTouchEnd - athTouchStart;


      if(Math.abs(distance) > 50){

        if(distance < 0){

          athNextSlide();

        }else{

          athPrevSlide();

        }

        athStartAutoplay();

      }

    },
    {passive:true}
  );


  athUpdateSlider();
  athStartAutoplay();

})();
