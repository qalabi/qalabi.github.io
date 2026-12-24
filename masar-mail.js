/* قايمة بريد واحدة لكل مواقع مجموعة مسار.
   تحط في أي صفحة:  <div id="masar-mail"></div>  +  <script src="https://qalabi.github.io/masar-mail.js?v=1" defer></script>
   البريد بيتحفظ في جدول masar_emails على سوبابيز: إدخال بس، مفيش أي قراءة عامة. */
(function () {
  var SB = 'https://looepytttvyowhtenmnp.supabase.co';
  var KEY = 'sb_publishable_plh7kOsXIUyhygzfOLwrGA_udznt6Df';
  var PORTAL = 'https://qalabi.github.io/masar/account.html';

  var T = {
    ar: {
      line: 'من مجموعة مسار — حساب واحد على كل مواقعها',
      label: 'بريدك الإلكتروني',
      ph: 'name@example.com',
      btn: 'أضفني للقائمة',
      note: 'بريد واحد بس، وبنبعت لما يكون فيه حاجة تستاهل. تقدر تطلب إزالة بريدك في أي وقت.',
      ok: 'وصلنا بريدك. شكرًا.',
      bad: 'اكتب بريد صحيح.',
      err: 'تعذّر الإرسال. جرّب تاني.',
      sending: 'بيبعت…'
    },
    en: {
      line: 'From the Masar group — one account across all its sites',
      label: 'Your email',
      ph: 'name@example.com',
      btn: 'Add me to the list',
      note: 'One email, sent only when there is something worth sending. You can ask to be removed at any time.',
      ok: 'Got it. Thank you.',
      bad: 'Enter a valid email.',
      err: 'Could not send. Try again.',
      sending: 'Sending…'
    }
  };

  function lang() {
    var l = (document.documentElement.getAttribute('lang') || '').toLowerCase();
    if (l.indexOf('en') === 0) return 'en';
    try { if (localStorage.getItem('capontra-lang') === 'en') return 'en'; } catch (e) {}
    return 'ar';
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function mount(box) {
    var L = T[lang()], done = false;
    box.innerHTML =
      '<form class="mm-form" novalidate>' +
        '<label class="mm-lab" for="mm-email">' + esc(L.label) + '</label>' +
        '<div class="mm-row">' +
          '<input id="mm-email" class="mm-in" type="email" inputmode="email" autocomplete="email" placeholder="' + esc(L.ph) + '" aria-label="' + esc(L.label) + '">' +
          '<button class="mm-btn" type="submit">' + esc(L.btn) + '</button>' +
        '</div>' +
        '<p class="mm-note">' + esc(L.note) + '</p>' +
        '<p class="mm-msg" role="status" hidden></p>' +
      '</form>' +
      '<p class="mm-line"><a href="' + PORTAL + '">' + esc(L.line) + '</a></p>';

    var f = box.querySelector('.mm-form');
    var input = box.querySelector('.mm-in');
    var msg = box.querySelector('.mm-msg');
    var btn = box.querySelector('.mm-btn');

    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (done) return;
      var v = (input.value || '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || v.length > 160) {
        msg.hidden = false; msg.textContent = L.bad; return;
      }
      btn.disabled = true; msg.hidden = false; msg.textContent = L.sending;
      fetch(SB + '/rest/v1/masar_emails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + KEY, Prefer: 'return=minimal' },
        body: JSON.stringify([{ email: v, site: location.hostname + location.pathname, lang: lang(), consent: true }])
      }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        done = true; input.value = ''; input.disabled = true; btn.disabled = true;
        msg.textContent = L.ok;
      }).catch(function () {
        btn.disabled = false; msg.textContent = L.err;
      });
    });
  }

  function start() {
    var boxes = document.querySelectorAll('#masar-mail, [data-masar-mail]');
    if (!boxes.length) {
      /* صفحات بتعيد رسم الفوتر بالكامل: نعمل الصندوق بنفسنا لو مش موجود */
      if (document.documentElement.hasAttribute('data-no-masar-mail')) return;
      var b = document.createElement('div');
      b.id = 'masar-mail';
      b.style.cssText = 'max-width:1100px;margin:26px auto 10px;padding:0 16px';
      document.body.appendChild(b);
      boxes = [b];
    }
    Array.prototype.forEach.call(boxes, function (b) { if (!b.dataset.mmDone) { b.dataset.mmDone = '1'; mount(b); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
