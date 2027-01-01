/* global AbortSignal, URL, URLSearchParams, crypto, document, fetch, history, location, navigator, sessionStorage, window */
const endpoint = "/api/burger-builder/v2/rooms";
const sessionKey = "milifix-burger-room";
const isToken = (value) => typeof value === "string" && /^[a-f0-9]{32}$/.test(value);
const makeToken = () => crypto.randomUUID().replaceAll("-", "");

const labels = {
  heading: ["Group order", "多人點餐", "グループ注文"],
  members: ["People", "人數上限", "上限人数"],
  perPerson: ["Items each", "每人品項", "1人の品数"],
  hours: ["Hours", "時限（小時）", "期限（時間）"],
  privacy: [
    "Anyone with the link can see nicknames and orders.",
    "有連結的人都能看到暱稱和餐點。",
    "リンクを持つ人にニックネームと注文が表示されます。",
  ],
  create: ["Create room", "建立房間", "ルームを作成"],
  join: ["Join room", "加入房間", "ルームに参加"],
  leave: ["Leave room", "離開房間", "ルームを退出"],
  invite: ["Copy invite", "複製邀請連結", "招待リンクをコピー"],
  nickname: ["Nickname (optional)", "暱稱（選填）", "ニックネーム（任意）"],
  save: ["Add current selection", "加入目前選擇", "現在の選択を追加"],
  saveOrder: ["Add my order", "加入我的點餐清單", "自分の注文リストを追加"],
  replace: ["Replace my items", "更新我的餐點", "自分の品目を更新"],
  remove: ["Remove my items", "移除我的餐點", "自分の品目を削除"],
  show: ["Show group order", "出示多人點餐單", "グループ注文を表示"],
  empty: ["No items yet.", "目前沒有餐點。", "品目はまだありません。"],
  copied: ["Invite copied.", "已複製邀請連結。", "招待リンクをコピーしました。"],
  saved: ["Your items were saved.", "已儲存你的餐點。", "品目を保存しました。"],
  removed: ["Your items were removed.", "已移除你的餐點。", "品目を削除しました。"],
  you: ["You", "你", "あなた"],
  expired: ["This room is unavailable or expired.", "房間不存在或已過期。", "ルームが見つからないか、期限が切れています。"],
  full: ["Room full.", "房間已滿。", "満室です。"],
  tooMany: ["Too many items. Remove some and try again.", "品項超過上限，請先移除部分餐點。", "品数を減らしてください。"],
  recipe: ["Choose a valid burger first.", "請先配好一個漢堡。", "先に有効なバーガーを選んでください。"],
  input: ["Check your nickname and selection.", "請檢查暱稱與配方。", "ニックネームと選択を確認してください。"],
  rate: ["Too many requests. Try again in a minute.", "操作過於頻繁，請稍等一分鐘。", "操作が多すぎます。1分後に再試行してください。"],
  unavailable: ["Could not sync. Try again when connected.", "暫時無法同步，請確認網路後再試。", "同期できませんでした。接続を確認して再試行してください。"],
};

function restoreSession() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(sessionKey));
    if (isToken(stored?.room) && isToken(stored.member)) return stored;
  } catch {}
  return null;
}

function keepSession(session) {
  try {
    if (session) sessionStorage.setItem(sessionKey, JSON.stringify(session));
    else sessionStorage.removeItem(sessionKey);
  } catch {}
}

async function api(session, action, items) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...session, action, ...(items && { items }) }),
    signal: AbortSignal.timeout(10000),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

export function mountGroupRoom(root, { hasOrder, getItems, getLanguage, showTicket, onSaved }) {
  if (!root) return;
  const $ = (key) => root.querySelector(`[data-room="${key}"]`);
  const translate = (key) => labels[key]?.[({ en: 0, zh: 1, ja: 2 })[getLanguage()] ?? 0] ?? "";
  const nickname = $("name");
  const list = $("items");
  const status = $("status");
  const inviteUrl = $("inviteUrl");
  const fragment = () => new URLSearchParams(location.hash.slice(1));
  const initialInvite = fragment().get("room");
  let invited = isToken(initialInvite) ? initialInvite : null;
  let stored = restoreSession();
  const credentials = stored && { room: stored.room, member: stored.member };
  let session = stored?.active && (!invited || stored.room === invited) ? credentials : null;
  let snapshot = null;
  let statusKey = "";
  let busy = false;
  let queuedAction;
  let serviceAvailable = false;
  let itemLimit = Infinity;

  function render() {
    for (const el of root.querySelectorAll("[data-room-label]")) {
      el.textContent = translate(el.dataset.roomLabel);
    }
    $("join").hidden = !invited || invited === session?.room;
    $("create").hidden = Boolean(snapshot);
    $("active").hidden = !snapshot;
    const ownItem = snapshot?.items.some((item) => item.own);
    $("save").textContent = translate(ownItem ? "replace" : hasOrder() ? "saveOrder" : "save");
    $("remove").hidden = !ownItem;
    $("empty").hidden = Boolean(snapshot?.items.length);
    $("show").disabled = busy || !snapshot?.englishTicket;
    for (const key of ["join", "create", "save", "remove", "leave"]) $(key).disabled = busy || !serviceAvailable;
    status.textContent = translate(statusKey);
    const items = snapshot?.items ?? [];
    const content = items.map(({ name, recipeName, ticket, own }) => {
      const item = document.createElement("li");
      const heading = document.createElement("strong");
      heading.textContent = [own ? translate("you") : name, recipeName].filter(Boolean).join(" · ");
      const details = document.createElement("div");
      details.textContent = ticket;
      details.className = "group-room-item-ticket";
      item.append(heading, details);
      return item;
    });
    list.replaceChildren(...content);
  }

  function clearInvitation() {
    const url = new URL(location.href);
    const params = fragment();
    if (params.has("room")) {
      params.delete("room");
      url.hash = params.toString();
      history.replaceState(history.state, "", url);
    }
    invited = null;
  }

  function leaveRoom() {
    if (session) {
      stored = { ...session, active: false };
      keepSession(stored);
    }
    session = null;
    snapshot = null;
    nickname.value = "";
    inviteUrl.hidden = true;
    inviteUrl.value = "";
    statusKey = "";
    clearInvitation();
    render();
  }

  async function sync(action = "read", target = session, items, show = false) {
    if (!target) return;
    if (busy) {
      if (action !== "read" || target !== session || show) {
        queuedAction = () => sync(action, target, items, show);
      }
      return;
    }
    busy = true;
    if (action !== "read" || show) render();
    try {
      const entering = !snapshot || session !== target;
      snapshot = await api(target, action, items);
      if (session !== target) {
        session = target;
        stored = { ...session, active: true };
        keepSession(stored);
      }
      if (entering) {
        nickname.value = snapshot.items.find((entry) => entry.own)?.name ?? "";
        clearInvitation();
      }
      if (action === "save") {
        statusKey = "saved";
        onSaved();
      }
      else if (action === "remove") statusKey = "removed";
      else if (statusKey === "unavailable" || statusKey === "rate") statusKey = "";
      if (show && snapshot.englishTicket) showTicket(snapshot.englishTicket);
    } catch (error) {
      statusKey = labels[error.message] ? error.message : "unavailable";
      if (statusKey === "expired" && target === session) {
        leaveRoom();
        stored = null;
        keepSession(null);
        statusKey = "expired";
      }
    } finally {
      busy = false;
      render();
      const next = queuedAction;
      queuedAction = undefined;
      next?.();
    }
  }

  $("create").onclick = () => sync("create", { room: makeToken(), member: makeToken() });
  $("join").onclick = () => sync("read", {
    room: invited,
    member: stored?.room === invited ? stored.member : makeToken(),
  });
  $("leave").onclick = () => {
    if (busy) queuedAction = leaveRoom;
    else leaveRoom();
  };
  $("save").onclick = async () => {
    const target = session;
    const items = await getItems();
    if (!items) return;
    if (!items.length || items.length > itemLimit) {
      statusKey = items.length ? "tooMany" : "recipe";
      render();
      return;
    }
    const name = nickname.value.trim();
    sync("save", target, items.map((item) => ({ ...item, ...(name && { name }) })));
  };
  $("remove").onclick = () => sync("remove");
  $("show").onclick = () => sync("read", session, undefined, true);
  $("invite").onclick = async () => {
    if (!session || !snapshot) return;
    const url = new URL("/burger.builder/", location.origin);
    url.hash = new URLSearchParams({ room: session.room }).toString();
    try {
      await navigator.clipboard.writeText(url.href);
      statusKey = "copied";
    } catch {
      inviteUrl.hidden = false;
      inviteUrl.value = url.href;
      inviteUrl.focus();
      inviteUrl.select();
    }
    render();
  };
  window.addEventListener("hashchange", () => {
    const room = fragment().get("room");
    invited = isToken(room) ? room : null;
    if (invited) {
      root.hidden = false;
      root.open = true;
      root.scrollIntoView({ block: "start" });
    }
    render();
  });
  fetch(endpoint, { signal: AbortSignal.timeout(5000) })
    .then((response) => response.json())
    .then((limits) => {
      serviceAvailable = limits.available === true;
      const fields = ["maxMembers", "maxItemsPerMember", "lifetimeHours"];
      if (fields.every(key => Number.isInteger(limits[key]) && limits[key] > 0)) {
        for (const key of fields) $(key).textContent = String(limits[key]);
        itemLimit = limits.maxItemsPerMember;
        $("limits").hidden = false;
      }
      if (!serviceAvailable && !invited && !session) return;
      root.hidden = false;
      if (invited || session) root.open = true;
      if (invited) root.scrollIntoView({ block: "start" });
      if (serviceAvailable) {
        sync();
        window.setInterval(() => {
          if (!document.hidden && !root.hidden) sync();
        }, 5000);
      } else statusKey = "unavailable";
      render();
    })
    .catch(() => {
      if (!invited && !session) return;
      root.hidden = false;
      root.open = true;
      statusKey = "unavailable";
      render();
    });
  return render;
}
