/**
 * detail.js —— 楼盘详情页（最重要）
 * 职责：字段展示、图片相册、地图点位、对外资料/私密笔记、状态切换、字段编辑
 */

window.Detail = (() => {
  let currentId = null;
  let galleryIdx = 0;

  function mount(container, id) {
    currentId = id;
    const b = Store.getById(id);
    if (!b) {
      container.innerHTML = '<div class="empty-hint" style="text-align:center;padding:40px 0;">楼盘不存在或已删除</div>';
      return;
    }
    Store.addRecent(id);
    galleryIdx = 0;
    container.innerHTML = buildHTML(b);
    bindEvents(container, b);
  }

  function buildHTML(b) {
    const meta = Utils.statusMeta(b.status);
    const statuses = ['热推', '正常', '已租罄', '待释放', '观望'];
    const statusSwitch = statuses.map(s =>
      `<button class="status-opt ${s === b.status ? 'active' : ''}" data-status="${s}">${s}</button>`
    ).join('');

    // 图片相册
    const images = Array.isArray(b.images) ? b.images.filter(Boolean) : [];
    let galleryHtml;
    if (images.length === 0) {
      galleryHtml = `<div class="gallery-empty">暂无图片，点「编辑」上传</div>`;
    } else {
      const slides = images.map(img => `<div class="gallery-slide"><img src="${Utils.esc(img)}" alt="" loading="lazy" onerror="this.parentElement.innerHTML='<div style=\'height:100%;display:flex;align-items:center;justify-content:center;color:#9ca3af;\'>图片加载失败</div>';" /></div>`).join('');
      const dots = images.map((_, i) => `<span class="gallery-dot ${i === 0 ? 'active' : ''}"></span>`).join('');
      galleryHtml = `
        <div class="gallery" data-count="${images.length}">
          <div class="gallery-track">${slides}</div>
          <button class="gallery-nav gallery-prev">‹</button>
          <button class="gallery-nav gallery-next">›</button>
          <div class="gallery-dots">${dots}</div>
        </div>`;
    }

    // 字段
    const m = b.metro || {};
    const p = b.property || {};

    return `
      <div class="topbar">
        <button class="topbar-back" data-action="back">‹</button>
        <span class="topbar-title">楼盘详情</span>
        <span class="topbar-spacer"></span>
        <button class="btn btn-sm btn-outline" data-action="edit">✎ 编辑</button>
      </div>

      <div class="detail-header">
        <div class="status-badge" style="color:${meta.color};background:${meta.bg};">${meta.label}</div>
        <h1 class="detail-title">${Utils.esc(b.name)}</h1>
        ${b.alias ? `<div class="detail-meta">别名：${Utils.esc(b.alias)}</div>` : ''}
        <div class="detail-meta">${Utils.esc(b.area || '')}${b.address ? ' · ' + Utils.esc(b.address) : ''}</div>
        <div class="card-rent" style="margin-top:8px;">${Utils.esc(b.rentRange || '租金面议')}</div>
      </div>

      <div id="detail-gallery">${galleryHtml}</div>

      <div class="status-switch" id="status-switch">${statusSwitch}</div>

      <!-- 核心信息 -->
      <div class="section-title"><span class="dot"></span>基本信息</div>
      <table class="field-table">
        ${fieldRow('地铁', [m.line, m.station, m.distance].filter(Boolean).join(' / ') || '—')}
        ${fieldRow('建成年份', b.builtYear)}
        ${fieldRow('总层数', b.floors)}
        ${fieldRow('开发商', b.developer)}
        ${fieldRow('物业', p.company)}
        ${fieldRow('物业费', p.fee)}
        ${fieldRow('空调时间', b.acTime)}
        ${fieldRow('电梯', b.elevators)}
        ${fieldRow('总建筑面积', b.totalArea)}
        ${fieldRow('标准层面积', b.floorArea)}
        ${fieldRow('层高/净高', b.floorHeight)}
        ${fieldRow('承重', b.load)}
        ${fieldRow('押金', b.deposit)}
        ${fieldRow('免租期', b.freePeriod)}
        ${fieldRow('空置状态', b.vacancy)}
        ${fieldRow('停车场', b.parking)}
        ${fieldRow('配套', b.facilities)}
        ${fieldRow('知名企业', b.tenants)}
        ${fieldRow('佣金政策', b.commission)}
      </table>

      <!-- 可租单元 -->
      <div class="section-title"><span class="dot"></span>可租单元</div>
      ${unitsHTML(b.units)}

      <!-- 对外资料 -->
      <div class="note-card note-public">
        <h4>📋 对外资料（给客户看）</h4>
        <div class="note-text ${b.publicNote ? '' : 'empty'}">${b.publicNote ? Utils.esc(b.publicNote) : '暂无对外资料'}</div>
      </div>

      <!-- 私密笔记 -->
      <div class="note-card note-private">
        <h4>🔒 内部私密笔记（仅自己可见）</h4>
        <div class="note-text ${b.privateNote ? '' : 'empty'}">${b.privateNote ? Utils.esc(b.privateNote) : '暂无私密笔记'}</div>
      </div>

      <!-- 操作 -->
      <div class="detail-actions">
        <button class="btn btn-primary" data-action="map">📍 地图定位</button>
        <button class="btn" data-action="edit">✎ 编辑</button>
      </div>
      <div class="detail-actions" style="margin-top:0;">
        <button class="btn btn-outline" data-action="archive" style="color:var(--warn);">归档/删除</button>
      </div>
    `;
  }

  function fieldRow(label, value) {
    const v = value || value === 0 ? value : '—';
    return `<tr><td class="f-label">${Utils.esc(label)}</td><td class="f-value">${Utils.esc(v)}</td></tr>`;
  }

  function unitsHTML(units) {
    if (!Array.isArray(units) || units.length === 0) {
      return '<div class="empty-hint">暂无登记可租单元</div>';
    }
    return `<ul style="margin:0;padding-left:20px;">${units.map(u => `<li style="margin:4px 0;">${Utils.esc(u)}</li>`).join('')}</ul>`;
  }

  function bindEvents(container, b) {
    // 返回
    container.querySelector('[data-action="back"]').addEventListener('click', () => App.showHome());

    // 编辑
    container.querySelectorAll('[data-action="edit"]').forEach(btn => {
      btn.addEventListener('click', () => App.showEditor(currentId));
    });

    // 地图定位
    container.querySelector('[data-action="map"]').addEventListener('click', () => {
      App.showMap(currentId);
    });

    // 归档
    container.querySelector('[data-action="archive"]').addEventListener('click', () => {
      App.confirm('确认归档该楼盘？', '归档后将从列表隐藏，可在「数据管理」中恢复或彻底删除。', () => {
        Store.archive(currentId);
        App.toast('已归档');
        App.showHome();
      });
    });

    // 状态切换
    container.querySelectorAll('#status-switch .status-opt').forEach(opt => {
      opt.addEventListener('click', () => {
        const s = opt.dataset.status;
        Store.update(currentId, { status: s });
        App.toast('状态已更新：' + s);
        mount(container, currentId); // 重渲染
      });
    });

    // 相册
    bindGallery(container);
  }

  function bindGallery(container) {
    const gallery = container.querySelector('.gallery');
    if (!gallery) return;
    const count = parseInt(gallery.dataset.count, 10) || 0;
    const track = gallery.querySelector('.gallery-track');
    const dots = gallery.querySelectorAll('.gallery-dot');
    const update = () => {
      track.style.transform = `translateX(-${galleryIdx * 100}%)`;
      dots.forEach((d, i) => d.classList.toggle('active', i === galleryIdx));
    };
    gallery.querySelector('.gallery-prev').addEventListener('click', () => {
      galleryIdx = (galleryIdx - 1 + count) % count;
      update();
    });
    gallery.querySelector('.gallery-next').addEventListener('click', () => {
      galleryIdx = (galleryIdx + 1) % count;
      update();
    });
    // 触摸滑动
    let startX = 0;
    track.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
    track.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) {
        if (dx < 0) galleryIdx = (galleryIdx + 1) % count;
        else galleryIdx = (galleryIdx - 1 + count) % count;
        update();
      }
    }, { passive: true });
  }

  return { mount };
})();
