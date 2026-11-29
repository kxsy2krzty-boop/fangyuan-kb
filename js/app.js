/**
 * app.js —— 主入口
 * 职责：路由（首页/详情/地图/编辑）、主题切换、Toast、Modal、确认框
 * 页面结构：单页应用，通过 hash 路由切换视图。
 */

window.App = (() => {
  const ROUTES = { home: '', detail: 'detail', map: 'map', edit: 'edit' };
  let currentView = 'home';

  /* ============ 初始化 ============ */
  let _inited = false;
  function init() {
    if (_inited) return;
    _inited = true;
    Store.init();            // 初始化种子数据
    initTheme();
    bindGlobalUI();
    route();                 // 首屏路由
    window.addEventListener('hashchange', route);
  }

  /* ============ 路由 ============ */
  function route() {
    const hash = location.hash.replace(/^#\/?/, ''); // 如 "detail/xxx" 或 "map"
    const [view, param] = hash.split('/');
    const container = document.getElementById('app');

    if (view === 'detail' && param) {
      currentView = 'detail';
      Detail.mount(container, param);
    } else if (view === 'map') {
      currentView = 'map';
      mountMap(container, param);
    } else if (view === 'edit') {
      currentView = 'edit';
      Editor.mount(container, param || null);
    } else {
      currentView = 'home';
      Home.mount(container);
    }
    window.scrollTo(0, 0);
  }

  function mountMap(container, focusId) {
    container.innerHTML = `
      <div class="topbar">
        <button class="topbar-back" data-action="back">‹</button>
        <span class="topbar-title">地图总览</span>
        <span class="topbar-spacer"></span>
        <span style="font-size:12px;color:var(--text-3);">${Store.getAll().length} 个楼盘</span>
      </div>
      <div class="map-wrap">
        <div id="map-container"></div>
        <div class="map-legend">
          <div class="map-legend-item"><span class="map-legend-dot" style="background:#e11d48;"></span>热推</div>
          <div class="map-legend-item"><span class="map-legend-dot" style="background:#2563eb;"></span>正常</div>
          <div class="map-legend-item"><span class="map-legend-dot" style="background:#9ca3af;"></span>已租罄</div>
          <div class="map-legend-item"><span class="map-legend-dot" style="background:#f59e0b;"></span>待释放</div>
          <div class="map-legend-item"><span class="map-legend-dot" style="background:#7c3aed;"></span>观望</div>
        </div>
      </div>
    `;
    container.querySelector('[data-action="back"]').addEventListener('click', showHome);
    MapView.init('map-container', Store.getAll(), (b) => {
      // 点击 marker → 弹窗 → 跳详情
      if (window.AMap) {
        const info = new AMap.InfoWindow({
          content: `
            <div style="min-width:180px;padding:2px;">
              <div style="font-weight:700;margin-bottom:4px;">${Utils.esc(b.name)}</div>
              <div style="color:#666;font-size:12px;">${Utils.esc(b.area || '')}</div>
              <div style="color:#dc2626;font-size:13px;margin:4px 0;">${Utils.esc(b.rentRange || '')}</div>
              <button onclick="App.showDetail('${Utils.esc(b.id)}')" style="background:#2563eb;color:#fff;border:none;border-radius:6px;padding:6px 12px;font-size:13px;width:100%;">查看详情 →</button>
            </div>`,
          offset: new AMap.Pixel(0, -30),
        });
        info.open(MapView.getMap(), [b.lng, b.lat]);
      } else {
        showDetail(b.id);
      }
    });
    // 聚焦单个楼盘
    if (focusId) {
      const b = Store.getById(focusId);
      if (b && b.lng && b.lat && MapView.getMap()) {
        MapView.getMap().setCenter([b.lng, b.lat]);
        MapView.getMap().setZoom(16);
      }
    }
  }

  /* ============ 导航方法 ============ */
  function showHome() { location.hash = ''; }
  function showDetail(id) { location.hash = 'detail/' + id; }
  function showMap(focusId) { location.hash = 'map' + (focusId ? '/' + focusId : ''); }
  function showEditor(id) { location.hash = 'edit' + (id ? '/' + id : ''); }

  /* ============ 主题切换 ============ */
  function initTheme() {
    const saved = localStorage.getItem('fangyuan_theme');
    const theme = saved || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    applyTheme(theme);
  }
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('fangyuan_theme', theme);
    const btn = document.getElementById('theme-toggle');
    if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
  }
  function toggleTheme() {
    const cur = document.documentElement.getAttribute('data-theme');
    applyTheme(cur === 'dark' ? 'light' : 'dark');
  }

  /* ============ 全局 UI 绑定 ============ */
  function bindGlobalUI() {
    // 顶栏主题按钮
    document.getElementById('theme-toggle')?.addEventListener('click', toggleTheme);

    // 数据管理菜单
    document.getElementById('data-menu')?.addEventListener('click', openDataMenu);
  }

  function openDataMenu() {
    openModal(`
      <div class="modal-title">数据管理</div>
      <div style="display:flex;flex-direction:column;gap:10px;">
        <button class="btn btn-outline" id="dm-export">📤 导出全部数据包</button>
        <button class="btn btn-outline" id="dm-import">📥 导入数据包</button>
        <button class="btn btn-outline" id="dm-storage" style="color:var(--warn);">📦 存储占用</button>
        <button class="btn btn-danger" id="dm-clear">🗑️ 清空全部数据</button>
        <button class="btn" id="dm-close">关闭</button>
      </div>
    `, () => {
      document.getElementById('dm-export').addEventListener('click', () => { App.closeModal(); DataManager.exportAll(); });
      document.getElementById('dm-import').addEventListener('click', () => { App.closeModal(); DataManager.importPrompt(); });
      document.getElementById('dm-storage').addEventListener('click', () => {
        App.toast('本地存储占用：' + Utils.fmtBytes(Utils.storageUsage()));
      });
      document.getElementById('dm-clear').addEventListener('click', () => { App.closeModal(); DataManager.clearAll(); });
      document.getElementById('dm-close').addEventListener('click', App.closeModal);
    });
  }

  /* ============ Toast ============ */
  let toastTimer = null;
  function toast(msg) {
    let el = document.getElementById('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.className = 'toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  /* ============ Modal ============ */
  function openModal(innerHTML, afterRender) {
    const mask = document.createElement('div');
    mask.className = 'modal-mask';
    mask.id = 'modal-mask';
    mask.innerHTML = `<div class="modal-panel">${innerHTML}</div>`;
    mask.addEventListener('click', (e) => { if (e.target === mask) closeModal(); });
    document.body.appendChild(mask);
    if (afterRender) afterRender();
  }
  function closeModal() {
    const mask = document.getElementById('modal-mask');
    if (mask) mask.remove();
  }

  /* ============ 确认框 ============ */
  function confirm(title, message, onOk) {
    openModal(`
      <div class="modal-title">${Utils.esc(title)}</div>
      <p style="font-size:14px;color:var(--text-2);margin:0;white-space:pre-wrap;">${Utils.esc(message)}</p>
      <div class="modal-actions">
        <button class="btn" id="cf-cancel">取消</button>
        <button class="btn btn-danger" id="cf-ok">确认</button>
      </div>
    `, () => {
      document.getElementById('cf-cancel').addEventListener('click', closeModal);
      document.getElementById('cf-ok').addEventListener('click', () => { closeModal(); onOk(); });
    });
  }

  return {
    init, showHome, showDetail, showMap, showEditor,
    toast, openModal, closeModal, confirm, toggleTheme,
  };
})();

document.addEventListener('DOMContentLoaded', () => App.init());
// 兜底：若脚本在 DOM 已就绪后执行，立即初始化
if (document.readyState === 'complete' || document.readyState === 'interactive') {
  App.init();
}
