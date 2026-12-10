/* otjapp.com — "Request TestFlight access" form.
   Saves name + email to Supabase (public.testflight_requests) with the PUBLIC publishable key.
   The table is insert-only for the public: nobody can read the list from this site.
   The notification email to the official address is sent server-side by a database trigger. */
(function () {
  'use strict';
  var SUPABASE_URL = 'https://lgcsfdfdkzrzcefhpsqv.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_rIVT3EukkFgR7FCalcMkXw_ZxTH4zSR';
  var ENDPOINT = SUPABASE_URL + '/rest/v1/testflight_requests';
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  var form = document.getElementById('tf-request-form');
  if (!form) return;
  var nameEl = document.getElementById('tf-name');
  var emailEl = document.getElementById('tf-email');
  var hpEl = document.getElementById('tf-website');
  var btn = document.getElementById('tf-submit');
  var msg = document.getElementById('tf-request-msg');
  var btnLabel = btn.textContent;

  function show(kind, text) {
    msg.className = 'tf-msg' + (kind ? ' ' + kind : '');
    msg.textContent = text;
  }
  function setBusy(b) {
    btn.disabled = b;
    btn.textContent = b ? 'Sending…' : btnLabel;
    form.setAttribute('aria-busy', b ? 'true' : 'false');
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var name = (nameEl.value || '').trim().replace(/\s+/g, ' ');
    var email = (emailEl.value || '').trim();
    nameEl.removeAttribute('aria-invalid');
    emailEl.removeAttribute('aria-invalid');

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
      show('ok', 'Thanks! We’ll send your invite to that email.');
      form.reset();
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
      body: JSON.stringify({ name: name, email: email, source: 'otjapp.com', user_agent: ua || null })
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
        show('ok', 'Thanks! We’ll send your invite to that email.');
        form.reset();
      } else {
        show('err', 'Sorry, we couldn’t save your request. Please try again in a moment.');
      }
    });
  });
})();
