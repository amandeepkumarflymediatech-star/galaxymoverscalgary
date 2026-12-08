(function(){

  /* FAQ */
  const faqItems = document.querySelectorAll('.cor-faq-item');

  faqItems.forEach(function(item){

    const button = item.querySelector('.cor-faq-question');
    const answer = item.querySelector('.cor-faq-answer');

    button.addEventListener('click',function(){

      faqItems.forEach(function(other){

        if(other !== item){
          other.classList.remove('active');

          const otherAnswer = other.querySelector('.cor-faq-answer');
          otherAnswer.style.maxHeight = null;
        }

      });

      item.classList.toggle('active');

      if(item.classList.contains('active')){
        answer.style.maxHeight = answer.scrollHeight + 'px';
      }else{
        answer.style.maxHeight = null;
      }

    });

  });


  /* PROJECT CAROUSEL */
  const track = document.querySelector('.cor-track');
  const slides = document.querySelectorAll('.cor-slide');
  const dots = document.querySelectorAll('.cor-dot');
  const next = document.querySelector('.cor-next');
  const prev = document.querySelector('.cor-prev');
  const carousel = document.querySelector('.cor-carousel');

  let current = 0;
  let autoplay;

  function updateCarousel(){

    track.style.transform = 'translateX(-' + (current * 100) + '%)';

    dots.forEach(function(dot,index){
      dot.classList.toggle('active',index === current);
    });

  }

  function goNext(){
    current = (current + 1) % slides.length;
    updateCarousel();
  }

  function goPrev(){
    current = (current - 1 + slides.length) % slides.length;
    updateCarousel();
  }

  next.addEventListener('click',function(){
    goNext();
    restartAutoplay();
  });

  prev.addEventListener('click',function(){
    goPrev();
    restartAutoplay();
  });

  dots.forEach(function(dot,index){

    dot.addEventListener('click',function(){
      current = index;
      updateCarousel();
      restartAutoplay();
    });

  });


  function startAutoplay(){
    autoplay = setInterval(goNext,4500);
  }

  function stopAutoplay(){
    clearInterval(autoplay);
  }

  function restartAutoplay(){
    stopAutoplay();
    startAutoplay();
  }

  carousel.addEventListener('mouseenter',stopAutoplay);
  carousel.addEventListener('mouseleave',startAutoplay);


  /* TOUCH SWIPE */
  let touchStart = 0;
  let touchEnd = 0;

  carousel.addEventListener('touchstart',function(e){
    touchStart = e.changedTouches[0].screenX;
    stopAutoplay();
  },{passive:true});

  carousel.addEventListener('touchend',function(e){

    touchEnd = e.changedTouches[0].screenX;

    const distance = touchEnd - touchStart;

    if(Math.abs(distance) > 50){

      if(distance < 0){
        goNext();
      }else{
        goPrev();
      }

    }

    startAutoplay();

  },{passive:true});


  startAutoplay();

})();
