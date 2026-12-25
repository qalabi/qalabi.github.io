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


  var CSS = '.mm-wrap{max-width:560px;margin:0 auto;font:400 15px/1.6 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;color:#1b1b1b;text-align:start}'
    + '.mm-lab{display:block;font-weight:600;font-size:13px;margin:0 0 6px}'
    + '.mm-row{display:flex;gap:8px;flex-wrap:wrap}'
    + '.mm-in{flex:1 1 220px;min-width:0;padding:10px 12px;border:1px solid #cfd3d8;border-radius:10px;font:inherit;background:#fff;color:inherit}'
    + '.mm-in:focus{outline:2px solid #0f5f4a;outline-offset:1px}'
    + '.mm-btn{padding:10px 16px;border:0;border-radius:10px;background:#0f5f4a;color:#fff;font:600 14px/1 inherit;cursor:pointer}'
    + '.mm-btn:disabled{opacity:.6;cursor:default}'
    + '.mm-note{margin:8px 0 0;font-size:12.5px;line-height:1.5;color:#6b7280}'
    + '.mm-msg{margin:8px 0 0;font-size:13px;font-weight:600;color:#0f5f4a}'
    + '.mm-line{margin:14px 0 0;font-size:13px}'
    + '.mm-line a{color:#0f5f4a;text-decoration:none;font-weight:600}'
    + '.mm-line a:hover{text-decoration:underline}';
  function css() {
    if (document.getElementById('mm-css')) return;
    var st = document.createElement('style');
    st.id = 'mm-css'; st.textContent = CSS;
    document.head.appendChild(st);
  }

  function mount(box, forceLang) {
    css();
    var L = T[forceLang || lang()], done = false;
    box.innerHTML =
      '<div class="mm-wrap"><form class="mm-form" novalidate>' +
        '<label class="mm-lab" for="mm-email">' + esc(L.label) + '</label>' +
        '<div class="mm-row">' +
          '<input id="mm-email" class="mm-in" type="email" inputmode="email" autocomplete="email" placeholder="' + esc(L.ph) + '" aria-label="' + esc(L.label) + '">' +
          '<button class="mm-btn" type="submit">' + esc(L.btn) + '</button>' +
        '</div>' +
        '<p class="mm-note">' + esc(L.note) + '</p>' +
        '<p class="mm-msg" role="status" hidden></p>' +
      '</form>' +
      '<p class="mm-line"><a href="' + PORTAL + '">' + esc(L.line) + '</a></p></div>';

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

  /* إعادة الرسم عند تبديل اللغة من صفحة فيها زرار لغة.
     الصفحات اللي مش بتنادي الدالة دي بتشتغل زي ما هي بالحرف (توافق للخلف). */
  window.__qmailRender = function (forceLang) {
    var want = (forceLang === 'en' || forceLang === 'ar') ? forceLang : null;
    var boxes = document.querySelectorAll('#masar-mail, [data-masar-mail]');
    Array.prototype.forEach.call(boxes, function (b) {
      b.dataset.mmDone = '';
      b.innerHTML = '';
      mount(b, want);
      b.dataset.mmDone = '1';
    });
    return boxes.length;
  };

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
