import { themes } from '@/lib/themes';

/**
 * Inline bootstrap that applies the persisted theme before stylesheets load
 * (FOUC prevention). Shared between the root layout (which inlines it) and
 * next.config.ts (which hashes it for the Content-Security-Policy), so the
 * CSP hash can never drift from the script actually served.
 *
 * `<` is escaped so no theme token could ever terminate the inline
 * `</script>` block, and the theme lookup uses an own-property check so a
 * poisoned LocalStorage value like "__proto__" falls back to the default
 * instead of silently applying nothing.
 */
export function buildThemeScript(): string {
  const themesJson = JSON.stringify(themes).replace(/</g, '\\u003C');
  return (
    '(function(){try{' +
    "var s=localStorage.getItem('khmertype_settings');" +
    'var parsed=s?JSON.parse(s):null;' +
    "var theme=parsed&&typeof parsed.theme==='string'?parsed.theme:'khmer-night';" +
    `var themes=${themesJson};` +
    'var known=Object.prototype.hasOwnProperty.call(themes,theme);' +
    "var applied=known?theme:'khmer-night';" +
    "document.documentElement.setAttribute('data-theme',applied);" +
    'var vars=themes[applied];' +
    'for(var k in vars){document.documentElement.style.setProperty(k,vars[k]);}' +
    '}catch(e){}})();'
  );
}
