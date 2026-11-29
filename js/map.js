/**
 * map.js —— 地图模块（高德地图 JS API 2.0）
 * 职责：渲染楼盘点位、按状态配色、点击弹窗、跳转详情
 *
 * ★ 更换地图密钥：
 *   在 config.js 里修改 AMAP_KEY，或用你申请的高德 Web 端 JS API key。
 *   高德 key 申请：https://console.amap.com → 应用管理 → 创建应用 → 添加 key（服务平台选「Web端(JS API)」）。
 */

window.MapView = (() => {
  let map = null;
  let AMapLib = null;
  let markers = [];
  let clickHandler = null; // 跳详情回调

  function getAmapKey() {
    return (typeof CONFIG !== 'undefined' && CONFIG.AMAP_KEY) ? CONFIG.AMAP_KEY : '';
  }

  /* 动态加载高德 JS API（不阻塞首屏） */
  function loadAmap() {
    return new Promise((resolve, reject) => {
      if (window.AMap) { resolve(window.AMap); return; }
      const key = getAmapKey();
      if (!key) { reject(new Error('未配置高德地图 key')); return; }
      const script = document.createElement('script');
      script.src = `https://webapi.amap.com/maps?v=2.0&key=${encodeURIComponent(key)}&plugin=AMap.Scale,AMap.ToolBar`;
      script.onload = () => resolve(window.AMap);
      script.onerror = () => reject(new Error('高德地图脚本加载失败'));
      document.head.appendChild(script);
    });
  }

  /**
   * 初始化地图
   * @param {string} containerId 容器 id
   * @param {Array} buildings 楼盘列表（需含 lng/lat）
   * @param {Function} onTap 点击楼盘回调（传楼盘对象）
   */
  async function init(containerId, buildings, onTap) {
    clickHandler = onTap;
    const container = document.getElementById(containerId);
    if (!container) return;

    try {
      AMapLib = await loadAmap();
    } catch (e) {
      container.innerHTML = `<div class="map-error">
        <p>地图加载失败：${Utils.esc(e.message)}</p>
        <p class="map-error-tip">请在 config.js 中填写高德地图 Web 端 JS API 密钥（AMAP_KEY）。</p>
      </div>`;
      return;
    }

    map = new AMapLib.Map(containerId, {
      zoom: 13,
      center: [116.45, 39.91], // 北京朝阳 CBD
      viewMode: '2D',
    });
    map.addControl(new AMapLib.Scale());
    map.addControl(new AMapLib.ToolBar({ position: 'RB' }));

    renderMarkers(buildings);
    fitBounds(buildings);
  }

  function renderMarkers(buildings) {
    clearMarkers();
    const list = buildings.filter(b => b.lng && b.lat && !b.archived);
    list.forEach(b => {
      const meta = Utils.statusMeta(b.status);
      const marker = new AMapLib.Marker({
        position: [b.lng, b.lat],
        title: b.name,
        // 自定义图标：圆形+状态色
        icon: new AMapLib.Icon({
          size: new AMapLib.Size(26, 26),
          imageSize: new AMapLib.Size(26, 26),
          image: makeDotDataUrl(meta.color),
          imageOffset: new AMapLib.Pixel(0, 0),
        }),
        offset: new AMapLib.Pixel(-13, -13),
      });
      marker.setExtData(b);
      marker.on('click', () => {
        if (clickHandler) clickHandler(b);
      });
      marker.setMap(map);
      markers.push(marker);
    });
  }

  function clearMarkers() {
    markers.forEach(m => { try { m.setMap(null); } catch (e) {} });
    markers = [];
  }

  /* 用 canvas 生成状态色圆点图标 */
  function makeDotDataUrl(color) {
    const c = document.createElement('canvas');
    c.width = 26; c.height = 26;
    const ctx = c.getContext('2d');
    ctx.beginPath();
    ctx.arc(13, 13, 9, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    return c.toDataURL('image/png');
  }

  /* 自动缩放到包含所有点 */
  function fitBounds(buildings) {
    const list = buildings.filter(b => b.lng && b.lat && !b.archived);
    if (list.length === 0) return;
    if (list.length === 1) {
      map.setCenter([list[0].lng, list[0].lat]);
      map.setZoom(16);
      return;
    }
    map.setFitView(list.map(b => new AMapLib.Marker({ position: [b.lng, b.lat] })), false, [80, 80, 80, 80], 16);
  }

  function getMap() { return map; }

  return { init, renderMarkers, clearMarkers, loadAmap, getAmapKey, getMap };
})();
