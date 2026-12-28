/* otjapp.com — "Request iOS / Android Beta Access" form (Apple TestFlight or Google Play beta).
   Saves device + name + email to Supabase (public.testflight_requests) with the PUBLIC publishable key.
   The table is insert-only for the public: nobody can read the list from this site.
   The notification email to the official address is sent server-side by a database trigger.
   After a successful request, the form is replaced in place by a Step 2 confirmation card with a
   button to the beta app for the platform the person selected. */
(function () {
  'use strict';
  var SUPABASE_URL = 'https://lgcsfdfdkzrzcefhpsqv.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_rIVT3EukkFgR7FCalcMkXw_ZxTH4zSR';
  var ENDPOINT = SUPABASE_URL + '/rest/v1/testflight_requests';
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var PLATFORMS = {
    apple: {
      href: 'https://apps.apple.com/us/app/testflight/id899247664',
      cta: 'Download Apple TestFlight',
      text: 'Thanks! We’ll send your TestFlight invite to that email.',
      help: 'Install Apple’s free TestFlight app now so you’re ready to install On The Job as soon as your invite arrives.'
    },
    android: {
      href: 'https://play.google.com/apps/internaltest/4699884050681534966',
      cta: 'Open Google Play Beta',
      text: 'Thanks! We’ll send your Google Play beta invite to that email.',
      help: 'Open Google Play with the same Google account you entered here to accept the invite and install the beta once you’re approved.'
    }
  };

  var form = document.getElementById('tf-request-form');
  if (!form) return;
  var nameEl = document.getElementById('tf-name');
  var emailEl = document.getElementById('tf-email');
  var hpEl = document.getElementById('tf-website');
  var btn = document.getElementById('tf-submit');
  var msg = document.getElementById('tf-request-msg');
  var btnLabel = btn.textContent;
  var deviceEl = document.getElementById('tf-device');
  var radios = Array.prototype.slice.call(form.querySelectorAll('input[name="device"]'));
  var hint = document.getElementById('tf-email-hint');
  var intro = document.getElementById('tf-request-intro');
  var heading = document.getElementById('tf-request-heading');
  var step = document.querySelector('#testflight-request .tf-step:not(.tf-step-done)');
  var done = document.getElementById('tf-done');
  var doneText = document.getElementById('tf-done-text');
  var doneCta = document.getElementById('tf-done-cta');
  var doneHelp = document.getElementById('tf-done-help');
  var again = document.getElementById('tf-again');
  var HINTS = {
    '': 'Use the email for your Apple ID or Google account.',
    apple: 'Use the email for your Apple ID.',
    android: 'Use the email for your Google account.'
  };
  function getDevice() {
    for (var i = 0; i < radios.length; i++) if (radios[i].checked) return radios[i].value;
    return '';
  }
  function syncDevice() {
    radios.forEach(function (r) { r.parentNode.classList.toggle('selected', r.checked); });
    if (hint) hint.textContent = HINTS[getDevice()] || HINTS[''];
  }
  radios.forEach(function (r) {
    r.addEventListener('change', function () {
      deviceEl.removeAttribute('aria-invalid');
      if (msg.classList.contains('err')) show('', '');
      syncDevice();
    });
  });
  syncDevice();
  function resetForm() { form.reset(); syncDevice(); }

  function show(kind, text) {
    msg.className = 'tf-msg' + (kind ? ' ' + kind : '');
    msg.textContent = text;
  }
  function setBusy(b) {
    btn.disabled = b;
    btn.textContent = b ? 'Sending…' : btnLabel;
    form.setAttribute('aria-busy', b ? 'true' : 'false');
  }

  function showDone(device, email) {
    if (!done || !PLATFORMS[device]) {
      show('ok', 'Thanks! We’ll send your ' + (device === 'android' ? 'Google Play' : 'TestFlight') + ' invite to that email.');
      resetForm();
      return;
    }
    var p = PLATFORMS[device];
    doneCta.href = p.href;
    doneCta.textContent = p.cta;
    doneCta.setAttribute('target', '_blank');
    doneCta.setAttribute('rel', 'noopener');
    doneText.textContent = email ? p.text.replace('that email', email) : p.text;
    doneHelp.textContent = p.help;
    done.setAttribute('data-platform', device);
    show('', '');
    form.hidden = true;
    if (intro) intro.hidden = true;
    if (heading) heading.hidden = true;
    if (step) step.hidden = true;
    done.hidden = false;
    resetForm();
    try { done.focus({ preventScroll: true }); } catch (e) { done.focus(); }
    var card = done.closest ? done.closest('.tf-card') : null;
    if (card && card.getBoundingClientRect().top < 0) card.scrollIntoView({ block: 'start' });
  }

  if (again) {
    again.addEventListener('click', function () {
      done.hidden = true;
      form.hidden = false;
      if (intro) intro.hidden = false;
      if (heading) heading.hidden = false;
      if (step) step.hidden = false;
      show('', '');
      resetForm();
      if (radios[0]) radios[0].focus();
    });
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var device = getDevice();
    var name = (nameEl.value || '').trim().replace(/\s+/g, ' ');
    var email = (emailEl.value || '').trim();
    nameEl.removeAttribute('aria-invalid');
    emailEl.removeAttribute('aria-invalid');
    deviceEl.removeAttribute('aria-invalid');

    if (device !== 'apple' && device !== 'android') {
      deviceEl.setAttribute('aria-invalid', 'true');
      show('err', 'Please select your device type: Apple or Android.');
      radios[0].focus();
      return;
    }

    if (!name || name.length > 100) {
      nameEl.setAttribute('aria-invalid', 'true');
      show('err', 'Please enter your name.');
      nameEl.focus();
      return;
    }
    if (!email || email.length > 254 || !emailEl.checkValidity() || !EMAIL_RE.test(email)) {
      emailEl.setAttribute('aria-invalid', 'true');
      show('err', 'Please enter a valid email address.');
      emailEl.focus();
      return;
    }
    // Honeypot filled: a bot. Pretend it worked and save nothing.
    if (hpEl && hpEl.value) {
      showDone(device, '');
      return;
    }

    setBusy(true);
    show('', '');
    var ua = '';
    try { ua = String(navigator.userAgent || '').slice(0, 512); } catch (e) { ua = ''; }

    fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': 'Bearer ' + SUPABASE_KEY,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify({ name: name, email: email, device: device, source: 'otjapp.com', user_agent: ua || null })
    }).then(function (res) {
      if (res.ok) return 'ok';
      return res.json().catch(function () { return {}; }).then(function (body) {
        // Already requested with this email: treat as success.
        if (res.status === 409 || (body && body.code === '23505')) return 'ok';
        return 'err';
      });
    }).catch(function () {
      return 'err';
    }).then(function (result) {
      setBusy(false);
      if (result === 'ok') {
        showDone(device, email);
      } else {
        show('err', 'Sorry, we couldn’t save your request. Please try again in a moment.');
      }
    });
  });
})();
