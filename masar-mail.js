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
    },
    fr: {"line": "Du groupe Masar — un seul compte sur tous ses sites", "label": "Votre e-mail", "btn": "Ajoutez-moi à la liste", "note": "Un seul e-mail, envoyé uniquement quand il y a quelque chose qui vaut la peine. Vous pouvez demander à être retiré à tout moment.", "ok": "C’est noté. Merci.", "bad": "Entrez un e-mail valide.", "err": "Envoi impossible. Réessayez.", "sending": "Envoi…", "ph": "name@example.com"},
    es: {"line": "Del grupo Masar — una sola cuenta en todos sus sitios", "label": "Tu correo electrónico", "btn": "Añádeme a la lista", "note": "Un solo correo, y solo se envía cuando hay algo que merece la pena. Puedes pedir que te quiten cuando quieras.", "ok": "Recibido. Gracias.", "bad": "Escribe un correo válido.", "err": "No se pudo enviar. Inténtalo de nuevo.", "sending": "Enviando…", "ph": "name@example.com"},
    de: {"line": "Von der Masar-Gruppe — ein Konto für alle ihre Seiten", "label": "Ihre E-Mail-Adresse", "btn": "Zu der Liste hinzufügen", "note": "Eine einzige E-Mail, und nur wenn es etwas gibt, das sich lohnt. Sie können jederzeit darum bitten, entfernt zu werden.", "ok": "Erhalten. Danke.", "bad": "Geben Sie eine gültige E-Mail-Adresse ein.", "err": "Senden fehlgeschlagen. Versuchen Sie es erneut.", "sending": "Wird gesendet…", "ph": "name@example.com"},
    pt: {"line": "Do grupo Masar — uma só conta em todos os seus sites", "label": "Seu e-mail", "btn": "Adicionar-me à lista", "note": "Um só e-mail, enviado apenas quando houver algo que valha a pena. Pode pedir para ser removido a qualquer momento.", "ok": "Recebido. Obrigado.", "bad": "Escreva um e-mail válido.", "err": "Não foi possível enviar. Tente de novo.", "sending": "A enviar…", "ph": "name@example.com"},
    ru: {"line": "От группы Masar — один аккаунт на всех её сайтах", "label": "Ваш адрес электронной почты", "btn": "Добавить меня в список", "note": "Одно письмо, и только когда есть что-то стоящее. Вы можете в любой момент попросить удалить адрес.", "ok": "Получено. Спасибо.", "bad": "Введите правильный адрес.", "err": "Не удалось отправить. Попробуйте снова.", "sending": "Отправка…", "ph": "name@example.com"},
    zh: {"line": "来自 Masar 集团 — 一个账号贯通其所有站点", "label": "您的邮箱", "btn": "把我加入名单", "note": "只发一封邮件，而且只在有值得一读的内容时才发。您随时可以要求移除。", "ok": "已收到。谢谢。", "bad": "请填写有效的邮箱。", "err": "发送失败，请再试一次。", "sending": "发送中…", "ph": "name@example.com"},
    hi: {"line": "Masar समूह की ओर से — उसकी सभी साइटों पर एक ही खाता", "label": "आपका ईमेल", "btn": "मुझे सूची में जोड़ें", "note": "सिर्फ़ एक ईमेल, और तभी जब कुछ ऐसा हो जो पढ़ने लायक हो। आप कभी भी हटाने के लिए कह सकते हैं।", "ok": "मिल गया। धन्यवाद।", "bad": "सही ईमेल लिखें।", "err": "भेजा नहीं जा सका। फिर कोशिश करें।", "sending": "भेजा जा रहा है…", "ph": "name@example.com"},
    id: {"line": "Dari grup Masar — satu akun di semua situsnya", "label": "Email Anda", "btn": "Tambahkan saya ke daftar", "note": "Satu email saja, dan hanya dikirim kalau ada sesuatu yang layak. Anda bisa minta dikeluarkan kapan saja.", "ok": "Diterima. Terima kasih.", "bad": "Tulis email yang benar.", "err": "Gagal mengirim. Coba lagi.", "sending": "Mengirim…", "ph": "name@example.com"},
    tr: {"line": "Masar grubundan — tüm sitelerinde tek hesap", "label": "E-posta adresiniz", "btn": "Beni listeye ekle", "note": "Tek bir e-posta, yalnızca değerli bir şey olduğunda gönderilir. İstediğiniz zaman çıkarılmayı talep edebilirsiniz.", "ok": "Alındı. Teşekkürler.", "bad": "Geçerli bir e-posta yazın.", "err": "Gönderilemedi. Tekrar deneyin.", "sending": "Gönderiliyor…", "ph": "name@example.com"},
    ur: {"line": "Masar گروپ کی جانب سے — اس کی تمام سائٹوں پر ایک ہی اکاؤنٹ", "label": "آپ کا ای میل", "btn": "مجھے فہرست میں شامل کریں", "note": "صرف ایک ای میل، اور وہ بھی تب جب کوئی قابلِ قدر چیز ہو۔ آپ کسی بھی وقت ہٹانے کی درخواست کر سکتے ہیں۔", "ok": "مل گیا۔ شکریہ۔", "bad": "درست ای میل لکھیں۔", "err": "بھیجا نہیں جا سکا۔ دوبارہ کوشش کریں۔", "sending": "بھیجا جا رہا ہے…", "ph": "name@example.com"}
  };

  /* لغة الصندوق = لغة الصفحة، من نفس المصادر اللي الصفحة بتقرأ منها.
     لو اللغة مش موجودة في الجدول، بيرجع للعربي (أصل الموقع) مش للإنجليزي. */
  var KEYS = ['qalabi:lang', 'qalabi.lang', 'capontra-lang', 'sk-lang', 'rifqa:lang', 'bf-lang', 'mdq.lang'];
  function lang() {
    var c = null;
    try { if (window.QB_LANG) c = window.QB_LANG; } catch (e) {}
    if (!c) { try { c = new URLSearchParams(location.search).get('lang'); } catch (e) {} }
    if (!c) {
      var h = document.documentElement;
      c = h.getAttribute('lang') || h.getAttribute('data-lang') ||
          (document.body && document.body.getAttribute('data-lang'));
    }
    /* آخر حل: مفاتيح تخزين الصفحة — بعد سمة lang عشان مفاتيح المواقع
       بتتشارك على نفس الدومين وممكن تجيب لغة موقع تاني. */
    if (!c) {
      for (var i = 0; i < KEYS.length && !c; i++) {
        try { c = localStorage.getItem(KEYS[i]); } catch (e) {}
      }
    }
    c = String(c || '').toLowerCase().slice(0, 2);
    return T[c] ? c : 'ar';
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
