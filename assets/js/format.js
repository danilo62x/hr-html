/* ===== Format helpers — ports React src/lib/format.ts =====
   Locale-aware currency (BRL default), dates, relative time and tenure. */
(function (global) {
  const LOCALE_MAP = {
    'pt-BR': { locale: 'pt-BR', currency: 'BRL' },
    en: { locale: 'en-US', currency: 'USD' },
    es: { locale: 'es-ES', currency: 'EUR' },
  };

  function cfg(lang) {
    return LOCALE_MAP[lang] || LOCALE_MAP['pt-BR'];
  }

  function formatCurrency(value, lang) {
    const c = cfg(lang);
    return new Intl.NumberFormat(c.locale, {
      style: 'currency',
      currency: c.currency,
      maximumFractionDigits: value % 1 === 0 ? 0 : 2,
    }).format(value);
  }

  function formatCompact(value, lang) {
    const c = cfg(lang);
    return new Intl.NumberFormat(c.locale, { notation: 'compact', maximumFractionDigits: 1 }).format(value);
  }

  function formatDate(iso, lang) {
    const c = cfg(lang);
    return new Intl.DateTimeFormat(c.locale, { dateStyle: 'medium' }).format(new Date(iso));
  }

  function formatDayMonth(iso, lang) {
    const c = cfg(lang);
    return new Intl.DateTimeFormat(c.locale, { day: '2-digit', month: 'short' }).format(new Date(iso));
  }

  function formatMonthYear(period, lang) {
    const c = cfg(lang);
    const parts = period.split('-');
    return new Intl.DateTimeFormat(c.locale, { month: 'long', year: 'numeric' }).format(
      new Date(Number(parts[0]), Number(parts[1]) - 1, 1)
    );
  }

  function fromNow(iso, lang) {
    const c = cfg(lang);
    const rtf = new Intl.RelativeTimeFormat(c.locale, { numeric: 'auto' });
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.round(diff / 60000);
    if (Math.abs(mins) < 60) return rtf.format(-mins, 'minute');
    const hours = Math.round(mins / 60);
    if (Math.abs(hours) < 24) return rtf.format(-hours, 'hour');
    const days = Math.round(hours / 24);
    return rtf.format(-days, 'day');
  }

  function tenure(admissionIso, lang) {
    const start = new Date(admissionIso);
    const now = new Date();
    let months = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
    if (now.getDate() < start.getDate()) months -= 1;
    if (months < 0) months = 0;
    const years = Math.floor(months / 12);
    const rem = months % 12;

    const labels = {
      'pt-BR': { y: ['ano', 'anos'], m: ['mês', 'meses'] },
      en: { y: ['year', 'years'], m: ['month', 'months'] },
      es: { y: ['año', 'años'], m: ['mes', 'meses'] },
    };
    const l = labels[lang] || labels['pt-BR'];
    const parts = [];
    if (years > 0) parts.push(`${years} ${years === 1 ? l.y[0] : l.y[1]}`);
    if (rem > 0 || years === 0) parts.push(`${rem} ${rem === 1 ? l.m[0] : l.m[1]}`);
    return parts.join(', ');
  }

  global.Format = {
    formatCurrency,
    formatCompact,
    formatDate,
    formatDayMonth,
    formatMonthYear,
    fromNow,
    tenure,
  };
})(window);
