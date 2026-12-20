// Some Arabic phones and browsers draw the date field's own hint ("يوم/شهر/سنة") with every word mirrored.
// While a date field is empty and not being edited we hide the native hint and show our own text instead (see
// "input.blank" in app.css). The saved value is untouched.
const mark = (i) => i.classList.toggle("blank", !i.value);
const sweep = (root) => root.querySelectorAll?.("input[type=date]").forEach(mark);
sweep(document);
document.addEventListener("input", (e) => { if (e.target.matches?.("input[type=date]")) mark(e.target); }, true);
document.addEventListener("change", (e) => { if (e.target.matches?.("input[type=date]")) mark(e.target); }, true);
new MutationObserver((list) => { for (const m of list) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches("input[type=date]")) mark(n); else sweep(n); } })
  .observe(document.documentElement, { subtree: true, childList: true });
