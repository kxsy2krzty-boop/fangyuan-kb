/**
 * home.js —— 首页
 * 职责：搜索框、筛选标签、最近浏览、快捷入口、楼盘卡片列表
 */

window.Home = (() => {
  let activeTags = [];       // 当前选中的标签 key 数组
  let keyword = '';          // 当前搜索关键词

  function mount(container) {
    container.innerHTML = `
      <div class="search-wrap">
        <div class="search-box">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input class="search-input" id="home-search" type="search" placeholder="搜索楼盘名称 / 别名 / 片区 / 关键词" autocomplete="off" />
        </div>
        <div class="filter-row" id="filter-row"></div>
      </div>

      <div class="quick-grid">
        <div class="quick-item" data-nav="map"><span class="qi-icon">🗺️</span><span class="qi-label">地图总览</span></div>
        <div class="quick-item" data-nav="edit"><span class="qi-icon">➕</span><span class="qi-label">添加新项目</span></div>
        <div class="quick-item" data-nav="export"><span class="qi-icon">📤</span><span class="qi-label">导出数据</span></div>
        <div class="quick-item" data-nav="import"><span class="qi-icon">📥</span><span class="qi-label">导入数据包</span></div>
      </div>

      <div class="section-title" id="recent-title"><span class="dot"></span>最近浏览</div>
      <div id="recent-row" class="recent-row"></div>

      <div class="section-title" id="list-title"><span class="dot"></span>全部楼盘</div>
      <div class="stats-bar" id="stats-bar"></div>
      <div id="card-list" class="card-list" style="margin-top:10px;"></div>
      <div class="app-footer">单兵房源知识库 · 数据存于本机浏览器</div>
    `;

    // 渲染筛选标签
    const filterRow = container.querySelector('#filter-row');
    Search.TAGS.forEach(t => {
      const chip = document.createElement('button');
      chip.className = 'chip';
      chip.dataset.tag = t.key;
      chip.textContent = t.label;
      chip.addEventListener('click', () => toggleTag(t.key, chip));
      filterRow.appendChild(chip);
    });

    // 搜索框
    const input = container.querySelector('#home-search');
    input.value = keyword;
    input.addEventListener('input', Utils.debounce((e) => {
      keyword = e.target.value;
      renderCards();
    }, 200));

    // 快捷入口
    container.querySelectorAll('.quick-item').forEach(item => {
      item.addEventListener('click', () => {
        const nav = item.dataset.nav;
        if (nav === 'map') App.showMap();
        else if (nav === 'edit') App.showEditor();
        else if (nav === 'export') DataManager.exportAll();
        else if (nav === 'import') DataManager.importPrompt();
      });
    });

    renderRecent();
    renderCards();
  }

  function toggleTag(key, chip) {
    const idx = activeTags.indexOf(key);
    if (idx >= 0) { activeTags.splice(idx, 1); chip.classList.remove('active'); }
    else { activeTags.push(key); chip.classList.add('active'); }
    renderCards();
  }

  function renderCards() {
    const listEl = document.getElementById('card-list');
    const statsEl = document.getElementById('stats-bar');
    if (!listEl) return;
    const all = Store.getAll();
    const filtered = Search.filter(all, keyword, activeTags);
    statsEl.textContent = `共 ${all.length} 个楼盘，匹配 ${filtered.length} 个`;

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="empty-hint" style="text-align:center;padding:30px 0;">没有匹配的楼盘，换个关键词试试</div>`;
      return;
    }

    listEl.innerHTML = filtered.map(b => cardHTML(b)).join('');
    listEl.querySelectorAll('.card').forEach(card => {
      card.addEventListener('click', () => App.showDetail(card.dataset.id));
    });
  }

  function cardHTML(b) {
    const meta = Utils.statusMeta(b.status);
    const cover = (Array.isArray(b.images) && b.images[0]) ? b.images[0] : '';
    const coverHtml = cover
      ? `<img class="card-cover" src="${Utils.esc(cover)}" alt="" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" /><div class="card-cover" style="display:none;">暂无封面</div>`
      : `<div class="card-cover">暂无封面</div>`;
    const tags = (b.tags || []).slice(0, 4).map(t => `<span class="card-tag">${Utils.esc(t)}</span>`).join('');
    return `
      <div class="card" data-id="${Utils.esc(b.id)}">
        ${coverHtml}
        <div class="card-body">
          <div class="card-title-row">
            <span class="card-name">${Utils.esc(b.name)}</span>
            <span class="status-badge" style="color:${meta.color};background:${meta.bg};">${meta.label}</span>
          </div>
          ${b.alias ? `<div class="card-alias">${Utils.esc(b.alias)}</div>` : ''}
          <div class="card-area">${Utils.esc(b.area || '')}${b.address ? ' · ' + Utils.esc(b.address) : ''}</div>
          <div class="card-rent">${Utils.esc(b.rentRange || '租金面议')}</div>
          ${tags ? `<div class="card-tags">${tags}</div>` : ''}
        </div>
      </div>`;
  }

  function renderRecent() {
    const row = document.getElementById('recent-row');
    const title = document.getElementById('recent-title');
    if (!row) return;
    const recent = Store.getRecent();
    if (recent.length === 0) {
      if (title) title.style.display = 'none';
      row.innerHTML = '';
      return;
    }
    if (title) title.style.display = 'flex';
    row.innerHTML = recent.map(b =>
      `<div class="recent-item" data-id="${Utils.esc(b.id)}">${Utils.esc(b.name)}</div>`
    ).join('');
    row.querySelectorAll('.recent-item').forEach(el => {
      el.addEventListener('click', () => App.showDetail(el.dataset.id));
    });
  }

  /* 从外部刷新（返回首页时更新最近浏览） */
  function refresh() {
    renderRecent();
    renderCards();
  }

  return { mount, refresh };
})();
