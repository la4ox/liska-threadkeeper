/** Static, top-frame ISOLATED document_start. The page cannot rewrite this realm's latch. */
(() => {
  if (window.top !== window) return;
  const key = '__liskaChatGptScopeSchemaBirth';
  if (Object.getOwnPropertyDescriptor(globalThis, key)) return;
  const birth =
    /^https:\/\/chatgpt\.com\/#liska-chatgpt-scope-schema=([a-z0-9-]{16,128})(?![\s\S])/.exec(
      window.location.href
    );
  Object.defineProperty(globalThis, key, {
    value: birth
      ? `liska-chatgpt-scope-schema-birth/1:marker:${birth[1]}`
      : 'liska-chatgpt-scope-schema-birth/1:other',
    configurable: false,
    enumerable: false,
    writable: false,
  });
})();
