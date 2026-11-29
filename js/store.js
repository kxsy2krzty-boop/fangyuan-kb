/**
 * store.js —— 数据存储层
 * 职责：localStorage 读写、数据初始化、增删改查、导入导出、归档
 * 所有数据以 JSON 形式存于浏览器 localStorage，无后端。
 */

window.Store = (() => {
  const LS_KEY = 'fangyuan_kb_data_v1';   // 楼盘库主数据
  const LS_META = 'fangyuan_kb_meta_v1';  // 元数据（最近浏览等）

  /* ============ 数据模型（单个楼盘） ============
   * id: 唯一标识（时间戳+随机）
   * name: 楼盘名称
   * alias: 别名
   * status: 热推 / 正常 / 已租罄 / 待释放 / 观望
   * archived: 是否已归档（软删除）
   * 其余字段见 seed.js 示例，均为可编辑文本。
   */
  const DEFAULT_META = { recentIds: [] };

  function uid() {
    return 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  /* ---------- 读取 ---------- */
  function loadBuildings() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return null; // 无数据 → 触发种子初始化
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      console.error('读取楼盘数据失败', e);
      return [];
    }
  }

  function loadMeta() {
    try {
      return Object.assign({}, DEFAULT_META, JSON.parse(localStorage.getItem(LS_META) || '{}'));
    } catch (e) {
      return Object.assign({}, DEFAULT_META);
    }
  }

  /* ---------- 写入 ---------- */
  function saveBuildings(arr) {
    localStorage.setItem(LS_KEY, JSON.stringify(arr));
  }

  function saveMeta(meta) {
    localStorage.setItem(LS_META, JSON.stringify(meta));
  }

  /* ---------- 初始化种子数据 ---------- */
  function init() {
    const existing = loadBuildings();
    if (existing !== null && existing.length > 0) return existing;
    // 首次打开，写入种子数据
    const seed = (typeof window.SEED_BUILDINGS !== 'undefined') ? window.SEED_BUILDINGS : [];
    saveBuildings(seed);
    return seed;
  }

  /* ---------- CRUD ---------- */
  function getAll(includeArchived = false) {
    const all = loadBuildings();
    return includeArchived ? all : all.filter(b => !b.archived);
  }

  function getById(id) {
    return loadBuildings().find(b => b.id === id) || null;
  }

  function add(building) {
    const all = loadBuildings();
    building.id = building.id || uid();
    building.createdAt = building.createdAt || Date.now();
    building.updatedAt = Date.now();
    all.unshift(building);
    saveBuildings(all);
    return building;
  }

  function update(id, patch) {
    const all = loadBuildings();
    const idx = all.findIndex(b => b.id === id);
    if (idx === -1) return null;
    all[idx] = Object.assign({}, all[idx], patch, { updatedAt: Date.now() });
    saveBuildings(all);
    return all[idx];
  }

  /** 归档（软删除） */
  function archive(id) {
    return update(id, { archived: true });
  }

  /** 恢复归档 */
  function restore(id) {
    return update(id, { archived: false });
  }

  /** 硬删除 */
  function remove(id) {
    saveBuildings(loadBuildings().filter(b => b.id !== id));
  }

  function clearAll() {
    saveBuildings([]);
  }

  /* ---------- 最近浏览 ---------- */
  function addRecent(id) {
    const meta = loadMeta();
    meta.recentIds = [id, ...meta.recentIds.filter(x => x !== id)].slice(0, 20);
    saveMeta(meta);
  }

  function getRecent() {
    const meta = loadMeta();
    const map = {};
    loadBuildings().forEach(b => (map[b.id] = b));
    return meta.recentIds.map(id => map[id]).filter(Boolean);
  }

  /* ---------- 导入 / 导出 ---------- */
  function exportPackage() {
    const all = loadBuildings();
    const pkg = {
      app: 'fangyuan-kb',
      version: 1,
      exportedAt: new Date().toISOString(),
      count: all.length,
      buildings: all,
    };
    return JSON.stringify(pkg, null, 2);
  }

  /**
   * 导入数据包
   * @param {string} jsonStr JSON 文本
   * @param {'merge'|'overwrite'} mode 合并 / 覆盖
   * @returns {{ok:boolean, added:number, message:string}}
   */
  function importPackage(jsonStr, mode) {
    let pkg;
    try {
      pkg = JSON.parse(jsonStr);
    } catch (e) {
      return { ok: false, added: 0, message: 'JSON 解析失败，请确认是有效的房源数据包。' };
    }
    const incoming = Array.isArray(pkg) ? pkg : pkg.buildings;
    if (!Array.isArray(incoming) || incoming.length === 0) {
      return { ok: false, added: 0, message: '数据包为空或不包含房源（buildings 字段）。' };
    }
    // 规范化：确保每个楼盘有 id
    const normalized = incoming.map(b => {
      if (!b.id) b.id = uid();
      return b;
    });

    if (mode === 'overwrite') {
      saveBuildings(normalized);
      return { ok: true, added: normalized.length, message: `已覆盖导入 ${normalized.length} 个楼盘。` };
    }
    // merge：按 id 去重，新数据优先（覆盖同 id，保留导入包未含 id 的）
    const existing = loadBuildings();
    const existingMap = {};
    existing.forEach(b => (existingMap[b.id] = b));
    let added = 0;
    normalized.forEach(b => {
      if (!existingMap[b.id]) added++;
      existingMap[b.id] = b;
    });
    const merged = Object.values(existingMap);
    saveBuildings(merged);
    return { ok: true, added, message: `合并导入完成，新增 ${added} 个，合并后共 ${merged.length} 个楼盘。` };
  }

  return {
    init, getAll, getById, add, update, archive, restore, remove, clearAll,
    addRecent, getRecent, exportPackage, importPackage, uid,
  };
})();
