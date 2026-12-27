/* otjapp.com — "Open the app" links go to the mobile apps.
   iPhone / iPad: Apple TestFlight. Android: Google Play Alpha. Computers: a picker. */
(function () {
  'use strict';
  var APPLE_URL = 'https://apps.apple.com/us/app/testflight/id899247664';
  var ANDROID_URL = 'https://play.google.com/apps/internaltest/4699884050681534966';
  var REQUEST_URL = 'index.html#testflight-request';

  function platform() {
    var ua = navigator.userAgent || '';
    if (/android/i.test(ua)) return 'android';
    if (/iPad|iPhone|iPod/i.test(ua)) return 'apple';
    // iPadOS Safari reports itself as a Mac.
    if (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1) return 'apple';
    return 'desktop';
  }

  var links = Array.prototype.slice.call(document.querySelectorAll('a[data-open-app]'));
  if (!links.length) return;
  var kind = platform();

  if (kind !== 'desktop') {
    var url = kind === 'android' ? ANDROID_URL : APPLE_URL;
    links.forEach(function (a) { a.href = url; a.setAttribute('rel', 'noopener'); });
    return;
  }

  var dlg = null, opener = null;
  function build() {
    dlg = document.createElement('dialog');
    dlg.className = 'app-picker';
    dlg.id = 'app-picker';
    dlg.setAttribute('aria-labelledby', 'app-picker-title');
    dlg.innerHTML =
      '<div class="app-picker-inner">' +
      '<button type="button" class="app-picker-close" aria-label="Close">&times;</button>' +
      '<h2 id="app-picker-title">Get the On The Job app</h2>' +
      '<p>On The Job is a mobile app. Choose your device to install it.</p>' +
      '<div class="app-picker-list">' +
      '<a class="app-picker-opt" data-store="apple" href="' + APPLE_URL + '" target="_blank" rel="noopener"><strong>Apple TestFlight</strong><span>iPhone and iPad</span></a>' +
      '<a class="app-picker-opt" data-store="android" href="' + ANDROID_URL + '" target="_blank" rel="noopener"><strong>Google Play Alpha</strong><span>Android phones and tablets</span></a>' +
      '</div>' +
      '<p class="app-picker-foot">Not invited yet? <a href="' + REQUEST_URL + '" data-request>Request beta access</a></p>' +
      '</div>';
    document.body.appendChild(dlg);
    dlg.querySelector('.app-picker-close').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () { if (opener) opener.focus({ preventScroll: true }); });
    dlg.querySelector('[data-request]').addEventListener('click', function (e) {
      var target = document.getElementById('testflight-request');
      opener = null;
      dlg.close();
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        var first = target.querySelector('input');
        if (first) first.focus({ preventScroll: true });
      }
    });
  }

  links.forEach(function (a) {
    a.setAttribute('aria-haspopup', 'dialog');
    a.addEventListener('click', function (e) {
      if (typeof HTMLDialogElement !== 'function') return; // falls back to the request form
      e.preventDefault();
      if (!dlg) build();
      opener = a;
      dlg.showModal();
    });
  });
})();
