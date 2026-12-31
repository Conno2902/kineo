// JavaScript in der laufenden Kineo-WebView ausführen (Android-Emulator/Gerät).
//
//   adb forward tcp:9222 localabstract:webview_devtools_remote_<pid>
//   node tools/native/webview-eval.mjs "document.title"
//
// Nutzt das Chrome-DevTools-Protokoll über WebSocket (Node 22+ hat WebSocket eingebaut).
// Für Tests der Hülle: Erinnerung planen, Zustand lesen, Konsole prüfen.
const expr = process.argv[2];
if (!expr) { console.error("Ausdruck fehlt."); process.exit(2); }
const port = process.env.DEVTOOLS_PORT ?? "9222";
const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const page = list.find((t) => t.type === "page" && /localhost/.test(t.url)) ?? list[0];
if (!page) { console.error("Keine Seite gefunden."); process.exit(1); }
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
const send = (id, method, params) => new Promise((res) => {
  const onMsg = (ev) => { const m = JSON.parse(ev.data); if (m.id === id) { ws.removeEventListener("message", onMsg); res(m); } };
  ws.addEventListener("message", onMsg);
  ws.send(JSON.stringify({ id, method, params }));
});
const r = await send(1, "Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
ws.close();
if (r.result?.exceptionDetails) { console.error(JSON.stringify(r.result.exceptionDetails, null, 2)); process.exit(1); }
console.log(JSON.stringify(r.result?.result?.value ?? r.result?.result, null, 2));
