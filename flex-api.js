// Kết nối bảng điểm chung (lưu trên máy chủ, mọi máy đều thấy)
(function () {
  const HISTORY_KEY = 'examFlexHistory'; // bài làm của riêng máy này (để chọn lại thiệp)
  const MINE_KEY = 'examFlexMine';       // id -> mã xóa của các điểm máy này đã đăng

  function readJSON(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  }

  function getMine() { return readJSON(MINE_KEY, {}); }

  function rememberMine(id, token) {
    const mine = getMine();
    mine[id] = token;
    localStorage.setItem(MINE_KEY, JSON.stringify(mine));
  }

  function forgetMine(id) {
    const mine = getMine();
    delete mine[id];
    localStorage.setItem(MINE_KEY, JSON.stringify(mine));
  }

  function getHistory() {
    const list = readJSON(HISTORY_KEY, []);
    return Array.isArray(list) ? list : [];
  }

  function addHistory(entry) {
    const list = getHistory();
    list.unshift(entry);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 30)));
  }

  async function fetchScores() {
    const res = await fetch('/api/scores', { cache: 'no-store' });
    if (!res.ok) throw new Error('Không tải được bảng điểm chung');
    return res.json();
  }

  // Đăng điểm lên bảng chung + lưu vào lịch sử của máy này
  async function postScore({ name, examTitle, score, quote = '' }) {
    const time = new Date().toLocaleString('vi-VN');
    let saved = null;
    try {
      const res = await fetch('/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, examTitle, score, quote }),
        keepalive: true,
      });
      if (res.ok) {
        saved = await res.json();
        rememberMine(saved.id, saved.deleteToken);
      }
    } catch (e) { /* mất mạng: vẫn lưu lịch sử trên máy */ }

    addHistory({ id: saved?.id ?? null, name, examTitle, score, quote, time });
    return saved;
  }

  async function deleteScore(id) {
    const token = getMine()[id];
    if (!token) throw new Error('Bạn chỉ có thể xóa điểm do chính máy mình đăng');
    const res = await fetch(`/api/scores/${id}`, { method: 'DELETE', headers: { 'X-Delete-Token': token } });
    if (!res.ok && res.status !== 404) throw new Error('Xóa không thành công');
    forgetMine(id);
  }

  window.FlexAPI = { fetchScores, postScore, deleteScore, getMine, getHistory };
})();
