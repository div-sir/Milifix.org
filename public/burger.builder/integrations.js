/* global document, location, navigator, window */
const navigation = document.getElementById("client-nav");
const tabs = [...navigation.querySelectorAll("a")];
const panels = tabs.map((tab) => document.getElementById(tab.hash.slice(1)));

function activate(index, focus = false) {
  tabs.forEach((tab, position) => {
    const active = position === index;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    panels[position].hidden = !active;
    if (active && focus) tab.focus();
  });
}

navigation.setAttribute("role", "tablist");
tabs.forEach((tab, index) => {
  const panel = panels[index];
  tab.setAttribute("role", "tab");
  tab.setAttribute("aria-controls", panel.id);
  panel.setAttribute("role", "tabpanel");
  panel.setAttribute("aria-labelledby", tab.id);
  panel.tabIndex = 0;
  tab.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.history.replaceState(null, "", tab.hash);
    activate(index);
  });
  tab.addEventListener("keydown", (event) => {
    let next;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else if (event.key === " ") next = index;
    else return;

    event.preventDefault();
    window.history.replaceState(null, "", tabs[next].hash);
    activate(next, true);
  });
});
function selectFromURL() {
  const index = tabs.findIndex((tab) => tab.hash === location.hash);
  activate(Math.max(0, index));
}
selectFromURL();
window.addEventListener("hashchange", selectFromURL);

for (const button of document.querySelectorAll("[data-copy]")) {
  const label = button.textContent;
  let reset;
  button.hidden = false;
  button.addEventListener("click", async () => {
    const target = document.getElementById(button.dataset.copy);
    const status = document.getElementById("copy-status");
    window.clearTimeout(reset);
    try {
      await navigator.clipboard.writeText(target.textContent.trim());
      button.textContent = "已複製";
      status.textContent = "已複製。";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(target);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      button.textContent = "請手動複製";
      status.textContent = "已選取文字，請手動複製。";
    }
    reset = window.setTimeout(() => { button.textContent = label; }, 2000);
  });
}
