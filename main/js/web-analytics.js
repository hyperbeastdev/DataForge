// Vercel serves this script on the production domain when Web Analytics is enabled.
if (location.origin === 'https://dataforgex.vercel.app') {
  window.va = window.va || function () {
    (window.vaq = window.vaq || []).push(arguments);
  };

  window.va('beforeSend', event => {
    if (event.type !== 'pageview') return null;

    const url = new URL(event.url);
    if (url.origin !== location.origin) return null;

    // Hash routes and query strings can contain form and response IDs.
    url.hash = '';
    url.search = '';
    return { ...event, url: url.href };
  });

  const script = document.createElement('script');
  script.src = '/_vercel/insights/script.js';
  document.head.append(script);
}
