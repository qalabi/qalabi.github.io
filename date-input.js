/* القاعدة المشتركة — حقول التاريخ في كل المواقع.
   المتصفح بيرسم input[type=date] بصيغة لغة المتصفح (mm/dd/yyyy) مش لغة الصفحة،
   فالزائر العربي بيشوف شهر/يوم بالسالب. السكربت ده بيحوّل كل حقل تاريخ لحقل نص
   بصيغة يوم/شهر/سنة، وبيتحقق من التاريخ، وبيحفظ النص اللي كتبه المستخدم في
   الحقل الأصلي (hidden) عشان أي كود بيقرأ value يلاقي اللي الزائر شافه.
   يُستدعى مرة واحدة: <script src="https://qalabi.github.io/date-input.js?v=1" defer></script> */
(function () {
  'use strict';
  if (window.__mqDateInput) return;
  window.__mqDateInput = true;

  function isArabic() {
    var l = (document.documentElement.getAttribute('lang') || 'ar').toLowerCase();
    return l.indexOf('ar') === 0 || l.indexOf('ur') === 0;
  }

  function digits(s) { return String(s).replace(/[^\d]/g, ''); }

  function format(v) {
    var d = digits(v).slice(0, 8);
    if (d.length <= 2) return d;
    if (d.length <= 4) return d.slice(0, 2) + '/' + d.slice(2);
    return d.slice(0, 2) + '/' + d.slice(2, 4) + '/' + d.slice(4);
  }

  function toISO(txt) {
    var m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(txt);
    if (!m) return '';
    var d = +m[1], mo = +m[2], y = +m[3];
    if (mo < 1 || mo > 12 || d < 1 || d > 31 || y < 1900 || y > 2200) return '';
    var dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return '';
    return y + '-' + ('0' + mo).slice(-2) + '-' + ('0' + d).slice(-2);
  }

  function upgrade(el) {
    if (!el || el.getAttribute('data-dt') === '1') return;
    if (el.type !== 'date') return;
    el.setAttribute('data-dt', '1');

    var txt = document.createElement('input');
    txt.type = 'text';
    txt.inputMode = 'numeric';
    txt.autocomplete = 'off';
    txt.dir = 'ltr';
    txt.maxLength = 10;
    txt.className = el.className || '';
    txt.id = el.id ? el.id + '-txt' : '';
    txt.setAttribute('data-dt-for', el.id || el.name || '');
    txt.placeholder = isArabic() ? 'يوم/شهر/سنة' : 'dd/mm/yyyy';
    txt.setAttribute('aria-label', el.getAttribute('aria-label') || el.name || '');
    if (el.getAttribute('min')) txt.setAttribute('data-min', el.getAttribute('min'));
    if (el.required) txt.required = true;

    // الحقل الأصلي يبقى موجود (hidden) بنفس الاسم، وقيمته = اللي الزائر كتبه
    el.type = 'hidden';
    if (el.parentNode) el.parentNode.insertBefore(txt, el.nextSibling);

    var label = document.querySelector('label[for="' + el.id + '"]');
    if (label) label.setAttribute('for', txt.id);

    function sync() {
      txt.value = format(txt.value);
      var iso = toISO(txt.value);
      el.value = txt.value;             // اللي الزائر شافه
      el.setAttribute('data-iso', iso); // والصيغة الآلية جنبه
      var bad = txt.value.length === 10 && !iso;
      txt.setAttribute('aria-invalid', bad ? 'true' : 'false');
      txt.style.borderColor = bad ? '#a8321f' : '';
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }

    txt.addEventListener('input', sync);
    txt.addEventListener('blur', sync);
    txt.addEventListener('keydown', function (e) {
      if (e.key === 'Backspace' || e.key === 'Delete' || e.key === 'Tab' || e.key === 'Enter') return;
      if (!/^\d$/.test(e.key) && e.key.length === 1) e.preventDefault();
    });

    if (el.value && /^\d{4}-\d{2}-\d{2}$/.test(el.value)) {
      var p = el.value.split('-');
      txt.value = p[2] + '/' + p[1] + '/' + p[0];
      el.value = txt.value;
      el.setAttribute('data-iso', toISO(txt.value));
    }
  }

  function sweep(root) {
    var list = (root || document).querySelectorAll('input[type="date"]');
    for (var i = 0; i < list.length; i++) upgrade(list[i]);
  }

  function start() {
    sweep(document);
    // نماذج بتترسم بعد كده (زي شيت المنشأة في دليل العيادات)
    try {
      new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var added = muts[i].addedNodes;
          for (var j = 0; j < added.length; j++) {
            var n = added[j];
            if (n.nodeType !== 1) continue;
            if (n.matches && n.matches('input[type="date"]')) upgrade(n);
            if (n.querySelectorAll) sweep(n);
          }
        }
      }).observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
