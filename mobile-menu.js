document.addEventListener('DOMContentLoaded', function () {
  const menuToggle = document.querySelector('.menu-toggle');
  const navMenu = document.getElementById('primary-menu');
  const nav = document.querySelector('nav[aria-label="Main navigation"]');

  if (!menuToggle || !navMenu || !nav) {
    return;
  }

  let backdrop = document.querySelector('.nav-backdrop');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.className = 'nav-backdrop';
    document.body.appendChild(backdrop);
  }

  const setMenuState = (isOpen) => {
    menuToggle.classList.toggle('active', isOpen);
    navMenu.classList.toggle('active', isOpen);
    backdrop.classList.toggle('active', isOpen);
    menuToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');

    if (isOpen) {
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = 'hidden';
      if (scrollbarWidth > 0) {
        document.body.style.paddingRight = `${scrollbarWidth}px`;
      }
    } else {
      document.body.style.overflow = '';
      document.body.style.paddingRight = '';
    }
  };

  menuToggle.addEventListener('click', function (event) {
    event.stopPropagation();
    setMenuState(!navMenu.classList.contains('active'));
  });

  navMenu.addEventListener('click', function (event) {
    if (event.target.closest('a')) {
      setMenuState(false);
    }
  });

  backdrop.addEventListener('click', function () {
    setMenuState(false);
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && navMenu.classList.contains('active')) {
      setMenuState(false);
      menuToggle.focus();
    }
  });

  let touchStartX = 0;
  let touchStartY = 0;

  navMenu.addEventListener(
    'touchstart',
    function (e) {
      touchStartX = e.changedTouches[0].clientX;
      touchStartY = e.changedTouches[0].clientY;
    },
    { passive: true }
  );

  navMenu.addEventListener(
    'touchend',
    function (e) {
      const diffX = e.changedTouches[0].clientX - touchStartX;
      const diffY = e.changedTouches[0].clientY - touchStartY;
      if (diffX > 60 && Math.abs(diffX) > Math.abs(diffY)) {
        setMenuState(false);
      }
    },
    { passive: true }
  );

  window.addEventListener('resize', function () {
    if (window.innerWidth > 980) {
      setMenuState(false);
    }
  });
});
