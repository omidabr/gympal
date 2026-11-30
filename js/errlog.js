// Keeps the last 20 errors on this phone (message, time, file and line) so "Report a problem" can include them.
// Never stores workout data, plans or names. Plain script (not a module) so it also catches errors while the app loads.
(function () {
  var KEY = 'gympalErrors', MAX = 20;
  function read() { try { return JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch (e) { return []; } }
  function add(msg, file, line, col) {
    try {
      var list = read();
      list.push({ t: Date.now(), m: String(msg || 'Unknown error').slice(0, 200), f: String(file || '').replace(/^https?:\/\/[^/]+/, '').slice(0, 80) + (line ? ':' + line + (col ? ':' + col : '') : '') });
      localStorage.setItem(KEY, JSON.stringify(list.slice(-MAX)));
    } catch (e) {}
  }
  window.addEventListener('error', function (e) { if (e.target === window) add(e.message, e.filename, e.lineno, e.colno); });
  window.addEventListener('unhandledrejection', function (e) {
    var r = e.reason, st = r && r.stack ? String(r.stack).split('\n')[1] || '' : '';
    var m = st.match(/(https?:\/\/[^\s)]+?):(\d+):(\d+)/);
    add('Unhandled: ' + (r && r.message ? r.message : r), m && m[1], m && m[2], m && m[3]);
  });
  window.gympalErrors = read;
})();
