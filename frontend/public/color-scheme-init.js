// Sets the <meta name="color-scheme"> from the stored override before first
// paint, so native UI surfaces (scrollbars, form controls, canvas background)
// never flash the wrong scheme. Referenced from index.html as a classic
// parser-blocking script: the production CSP (script-src 'self') forbids
// inline scripts, and module/deferred scripts would execute too late.
// The meta is the source of truth for the :root color-scheme rules in
// main.css; useThemeToggle.ts keeps it in sync afterwards.
try {
  document.querySelector('meta[name="color-scheme"]').content =
    localStorage.getItem('color-scheme') ?? 'light dark'
} catch {
  // localStorage can be blocked; the meta keeps its static "light dark" value.
}
