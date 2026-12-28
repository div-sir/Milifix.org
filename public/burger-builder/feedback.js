/* global AbortSignal, FormData, addEventListener, clearTimeout, document, fetch, location, removeEventListener, sessionStorage, setTimeout */
// “How bad is this site?” Asked once per session, after an order is finished.
// Uses the same endpoint as the shrine map: the hosting plan allows no more functions.
const mailTo = "support@milifix.com";
const askedKey = "milifix-burger-asked";
const quietTime = 1200;

/** 1 is best and 5 is worst, as in src/lib/shrine-feedback.js. */
export const ratings = [
  ["Not bad", "不爛", "ひどくない"],
  ["OK", "還行", "まあまあ"],
  ["Meh", "普通爛", "ややひどい"],
  ["Bad", "很爛", "ひどい"],
  ["Awful", "超爛", "最悪"],
];

const labels = {
  open: ["How bad is this site? Tell us", "這個網站有多爛？告訴我們", "このサイト、どれくらいひどい？"],
  title: ["How bad is this site?", "你覺得這個網站有多爛？", "このサイト、どれくらいひどい？"],
  close: ["Close feedback", "關閉評價", "評価を閉じる"],
  scale: ["Rating", "評分", "評価"],
  message: ["What should we fix first? (optional)", "哪裡最該改？（選填）", "いちばん直してほしいところは？（任意）"],
  note: [
    "Sent to support@milifix.com. Your order is not included. Leave a contact in your message if you want a reply.",
    "會寄到 support@milifix.com，不會附上你的餐點。想收到回覆，請在內容留下聯絡方式。",
    "support@milifix.com に送ります。注文内容は含まれません。返信が必要な場合は、本文に連絡先を書いてください。",
  ],
  send: ["Send", "送出", "送信"],
  mail: ["Send from my own email", "用自己的信箱寄", "自分のメールで送る"],
  sending: ["Sending…", "寄送中…", "送信中…"],
  best: ["“Not bad”! Thank you.", "「不爛」！謝謝你。", "「ひどくない」！ありがとうございます。"],
  sent: ["Sent. Thanks for being honest.", "寄出了，謝謝你說實話。", "送信しました。正直な声をありがとうございます。"],
  failed: [
    "We could not send it from here. The button below opens your email with everything filled in.",
    "網站這邊沒寄成功。按下面會打開你的信箱，內容已經填好。",
    "こちらから送信できませんでした。下のボタンを押すと、入力済みの内容でメールが開きます。",
  ],
  shown: ["Order done! Would you rate us too?", "點完餐了！順便幫我們評個分吧。", "注文完了！ついでに評価もお願いします。"],
  room: ["Your order is in! Would you rate us too?", "餐點送出了！順便幫我們評個分吧。", "注文を送りました！ついでに評価もお願いします。"],
};

export function mountFeedback({ getLanguage, closeDialog }) {
  const dialog = document.getElementById("feedbackDialog");
  const $ = (key) => dialog.querySelector(`[data-feedback="${key}"]`);
  const pick = (values) => values[{ en: 0, zh: 1, ja: 2 }[getLanguage()] ?? 0];
  const opener = document.getElementById("feedbackOpen");
  const form = $("form");
  let asked = false;
  let leadKey = "";
  let statusKey = "";
  let cancelAsk = () => {};

  function render() {
    opener.textContent = pick(labels.open);
    for (const key of ["title", "scale", "message", "note", "send", "mail"])
      $(key).textContent = pick(labels[key]);
    $("close").setAttribute("aria-label", pick(labels.close));
    form.querySelectorAll("[data-rating]").forEach((node, index) => {
      node.textContent = pick(ratings[index]);
    });
    $("lead").textContent = leadKey && pick(labels[leadKey]);
    $("lead").hidden = !leadKey;
    $("status").textContent = statusKey && pick(labels[statusKey]);
  }

  function wasAsked() {
    try {
      return asked || sessionStorage.getItem(askedKey) !== null;
    } catch {
      return asked;
    }
  }

  function showAction(key) {
    $("send").hidden = key !== "send";
    $("mail").hidden = key !== "mail";
  }

  function open(lead = "") {
    asked = true;
    try {
      sessionStorage.setItem(askedKey, "1");
    } catch {}
    leadKey = lead;
    statusKey = "";
    form.reset();
    showAction("send");
    render();
    dialog.showModal();
  }

  // Any tap or key within the quiet time means the person is still ordering.
  // Leave them alone and wait for the next finished order.
  function ask(lead) {
    cancelAsk();
    if (wasAsked()) return;
    const timer = setTimeout(() => {
      cancelAsk();
      if (!document.hidden && !document.querySelector("dialog[open]")) open(lead);
    }, quietTime);
    const events = ["pointerdown", "keydown", "wheel"];
    cancelAsk = () => {
      clearTimeout(timer);
      for (const type of events) removeEventListener(type, cancelAsk, true);
      cancelAsk = () => {};
    };
    for (const type of events) addEventListener(type, cancelAsk, { capture: true, passive: true });
  }

  opener.onclick = () => open();
  $("close").onclick = () => closeDialog(dialog);
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeDialog(dialog);
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const rating = Number(data.get("rating"));
    const message = String(data.get("message") ?? "");
    $("send").disabled = true;
    statusKey = "sending";
    render();
    try {
      const response = await fetch("/api/shrine-map/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Milifix-Request": "1" },
        // The address can hold a room invite or a recipe, so only the path is sent.
        body: JSON.stringify({ rating, message, page: location.pathname }),
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) throw new Error(String(response.status));
      statusKey = rating === 1 ? "best" : "sent";
      showAction("");
    } catch {
      const subject = `漢堡配置器評價：${rating}/5 ${ratings[rating - 1][1]}`;
      $("mail").href =
        `mailto:${mailTo}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
      statusKey = "failed";
      showAction("mail");
    } finally {
      $("send").disabled = false;
      render();
    }
  });
  // After a failed attempt, an edit needs a new message.
  form.addEventListener("input", () => {
    if ($("mail").hidden) return;
    showAction("send");
    statusKey = "";
    render();
  });
  render();
  return { ask, render };
}
