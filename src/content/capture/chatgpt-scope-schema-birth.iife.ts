/** Static, top-frame ISOLATED document_start. The page cannot rewrite this realm's latch. */
(() => {
  if (window.top !== window) return;
  const href = window.location.href;
  for (const [key, prefix, marker] of [
    [
      '__liskaChatGptScopeSchemaBirth',
      'liska-chatgpt-scope-schema-birth/1:',
      /^https:\/\/chatgpt\.com\/#liska-chatgpt-scope-schema=([a-z0-9-]{16,128})(?![\s\S])/,
    ],
    [
      '__liskaChatGptRequestGrammarBirth',
      'liska-chatgpt-request-grammar-birth/1:',
      /^https:\/\/chatgpt\.com\/#liska-chatgpt-request-grammar=([a-z0-9-]{16,128})(?![\s\S])/,
    ],
    [
      '__liskaChatGptInteractiveHeaderNamesBirth',
      'liska-chatgpt-interactive-header-names-birth/2:',
      /^https:\/\/chatgpt\.com\/#liska-chatgpt-interactive-header-names-v2=([a-z0-9-]{16,128})(?![\s\S])/,
    ],
    [
      '__liskaChatGptInteractiveRequestScopeBirth',
      'liska-chatgpt-interactive-request-scope-birth/1:',
      /^https:\/\/chatgpt\.com\/#liska-chatgpt-interactive-request-scope-v1=([a-z0-9-]{16,128}\.[1-9][0-9]{0,12})(?![\s\S])/,
    ],
  ]) {
    if (typeof key !== 'string' || typeof prefix !== 'string' || !(marker instanceof RegExp))
      continue;
    if (Object.getOwnPropertyDescriptor(globalThis, key)) continue;
    const birth = marker.exec(href);
    Object.defineProperty(globalThis, key, {
      value: birth ? `${prefix}marker:${birth[1]}` : `${prefix}other`,
      configurable: false,
      enumerable: false,
      writable: false,
    });
  }
})();
