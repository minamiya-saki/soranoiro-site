/* アトリエ・ソラノイロ — shared page behaviour */
(function () {
  'use strict';

  // ----- Drawer menu (SP / narrow screens) -----
  var menuBtn = document.querySelector('.menu-btn');
  var drawer = document.getElementById('drawer');

  function setMenu(open) {
    if (!menuBtn || !drawer) return;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
    drawer.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  }

  if (menuBtn && drawer) {
    // Keep the drawer just below the header, whatever its height.
    var header = document.querySelector('.site-header');
    var placeDrawer = function () {
      if (header) drawer.style.top = header.getBoundingClientRect().bottom + 'px';
    };
    menuBtn.addEventListener('click', function () {
      var open = menuBtn.getAttribute('aria-expanded') !== 'true';
      if (open) placeDrawer();
      setMenu(open);
    });
    drawer.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !drawer.hidden) {
        setMenu(false);
        menuBtn.focus();
      }
    });
    window.addEventListener('resize', function () {
      if (window.matchMedia('(min-width: 1181px)').matches) setMenu(false);
      else if (!drawer.hidden) placeDrawer();
    });
  }

  // ----- Fixed CTA on SP: show once the hero has scrolled away -----
  var sticky = document.querySelector('.sticky-cta');
  var hero = document.querySelector('.hero');
  var finalCta = document.querySelector('.final');
  if (sticky && hero && 'IntersectionObserver' in window) {
    var heroVisible = true;
    var finalVisible = false;
    var update = function () {
      sticky.classList.toggle('is-visible', !heroVisible && !finalVisible);
    };
    new IntersectionObserver(function (entries) {
      heroVisible = entries[0].isIntersecting;
      update();
    }).observe(hero);
    if (finalCta) {
      new IntersectionObserver(function (entries) {
        finalVisible = entries[0].isIntersecting;
        update();
      }).observe(finalCta);
    }
  }
})();
