/**
 * editor.js —— 编辑器 / 管理模块
 * 职责：新增楼盘、编辑楼盘、图片上传预览、删除/归档、导出/导入、清空数据
 */

window.Editor = (() => {
  let editingId = null;     // null=新增，否则=编辑该 id
  let tempImages = [];      // 编辑过程中的图片列表（string url/base64）

  function mount(container, id = null) {
    editingId = id;
    const b = id ? Store.getById(id) : null;
    tempImages = (b && Array.isArray(b.images)) ? b.images.slice() : [];

    const title = id ? '编辑楼盘' : '新增楼盘';
    container.innerHTML = `
      <div class="topbar">
        <button class="topbar-back" data-action="back">‹</button>
        <span class="topbar-title">${title}</span>
        <span class="topbar-spacer"></span>
        <button class="btn btn-sm btn-primary" data-action="save">保存</button>
      </div>

      <div class="form-card" style="margin-top:12px;">
        ${input('name', '楼盘名称', 'text', b && b.name, true)}
        ${input('alias', '别名', 'text', b && b.alias)}
        ${input('address', '地址', 'text', b && b.address)}
        ${input('area', '所属片区', 'text', b && b.area)}

        <div class="form-row">
          ${input('metroLine', '地铁路线', 'text', b && b.metro && b.metro.line)}
          ${input('metroStation', '地铁站', 'text', b && b.metro && b.metro.station)}
        </div>
        ${input('metroDistance', '地铁距离', 'text', b && b.metro && b.metro.distance)}

        ${input('builtYear', '建成年份', 'text', b && b.builtYear)}
        ${input('floors', '总层数', 'text', b && b.floors)}
        ${input('developer', '开发商', 'text', b && b.developer)}
        ${input('propertyCompany', '物业名称', 'text', b && b.property && b.property.company)}
        ${input('propertyFee', '物业费', 'text', b && b.property && b.property.fee)}
        ${input('acTime', '空调时间', 'text', b && b.acTime)}
        ${input('elevators', '电梯数量', 'text', b && b.elevators)}
        ${input('totalArea', '总建筑面积', 'text', b && b.totalArea)}
        ${input('floorArea', '标准层面积', 'text', b && b.floorArea)}
        ${input('floorHeight', '层高/净高', 'text', b && b.floorHeight)}
        ${input('load', '承重', 'text', b && b.load)}
        ${input('rentRange', '租金区间', 'text', b && b.rentRange)}
        <div class="form-row">
          ${input('deposit', '押金', 'text', b && b.deposit)}
          ${input('freePeriod', '常规免租期', 'text', b && b.freePeriod)}
        </div>
        ${textarea('units', '可租单元列表（每行一条）', b && Array.isArray(b.units) ? b.units.join('\n') : '')}
        ${input('vacancy', '空置状态', 'text', b && b.vacancy)}
        ${input('parking', '停车场', 'text', b && b.parking)}
        ${input('facilities', '配套', 'text', b && b.facilities)}
        ${input('tenants', '知名企业', 'text', b && b.tenants)}
        ${input('commission', '佣金政策', 'text', b && b.commission)}
        ${textarea('tags', '核心标签（逗号分隔，如：地铁近,精装）', b && Array.isArray(b.tags) ? b.tags.join(',') : '')}

        ${select('status', '楼盘状态', ['热推', '正常', '已租罄', '待释放', '观望'], b && b.status)}

        <!-- 图片 -->
        <div class="form-group">
          <label class="form-label">图片相册（外立面/大堂/样板间/平面图）</label>
          <div class="img-upload-list" id="img-list"></div>
          <div class="img-upload-add" id="img-add">＋</div>
          <input type="file" id="img-file" accept="image/*" multiple class="hidden" />
          <div style="font-size:12px;color:var(--text-3);margin-top:6px;">支持网络图片链接或本地图片（自动压缩）</div>
          <div style="margin-top:8px;display:flex;gap:8px;">
            <input class="form-input" id="img-url" type="url" placeholder="或粘贴图片链接后点添加" style="flex:1;" />
            <button class="btn btn-sm" id="img-url-add">添加链接</button>
          </div>
        </div>

        <!-- 笔记 -->
        ${textarea('publicNote', '对外资料（给客户看）', b && b.publicNote)}
        ${textarea('privateNote', '内部私密笔记（底价/业主情况/谈判要点/踩盘风险/更新时间）', b && b.privateNote)}
      </div>
    `;

    renderImages(container);
    bindEditorEvents(container);
  }

  function input(key, label, type, val, required = false) {
    const req = required ? '<span class="req">*</span>' : '';
    return `<div class="form-group">
      <label class="form-label">${label} ${req}</label>
      <input class="form-input" id="f-${key}" type="${type}" value="${Utils.esc(val || '')}" ${required ? 'data-required="1"' : ''} />
    </div>`;
  }
  function textarea(key, label, val) {
    return `<div class="form-group">
      <label class="form-label">${label}</label>
      <textarea class="form-textarea" id="f-${key}">${Utils.esc(val || '')}</textarea>
    </div>`;
  }
  function select(key, label, options, val) {
    const opts = options.map(o => `<option value="${o}" ${o === val ? 'selected' : ''}>${o}</option>`).join('');
    return `<div class="form-group">
      <label class="form-label">${label}</label>
      <select class="form-select" id="f-${key}">${opts}</select>
    </div>`;
  }

  function renderImages(container) {
    const list = container.querySelector('#img-list');
    list.innerHTML = tempImages.map((src, i) => `
      <div class="img-upload-item">
        <img src="${Utils.esc(src)}" alt="" onerror="this.parentElement.innerHTML='<div style=\'height:100%;display:flex;align-items:center;justify-content:center;color:#9ca3af;\'>图片失效</div>';" />
        <button class="img-upload-remove" data-img-idx="${i}">×</button>
      </div>`).join('');
    list.querySelectorAll('.img-upload-remove').forEach(btn => {
      btn.addEventListener('click', () => {
        tempImages.splice(parseInt(btn.dataset.imgIdx, 10), 1);
        renderImages(container);
      });
    });
  }

  function bindEditorEvents(container) {
    // 返回
    container.querySelector('[data-action="back"]').addEventListener('click', () => {
      if (editingId) App.showDetail(editingId);
      else App.showHome();
    });

    // 保存
    container.querySelector('[data-action="save"]').addEventListener('click', () => save(container));

    // 图片上传
    container.querySelector('#img-add').addEventListener('click', () => container.querySelector('#img-file').click());
    container.querySelector('#img-file').addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      App.toast(`正在压缩 ${files.length} 张图片…`);
      for (const f of files) {
        try {
          const dataUrl = await Utils.compressImage(f);
          tempImages.push(dataUrl);
        } catch (err) {
          App.toast('图片处理失败：' + err.message);
        }
      }
      renderImages(container);
      e.target.value = '';
      App.toast('图片已添加');
    });

    // 添加图片链接
    container.querySelector('#img-url-add').addEventListener('click', () => {
      const input = container.querySelector('#img-url');
      const url = input.value.trim();
      if (!url) return;
      tempImages.push(url);
      input.value = '';
      renderImages(container);
    });
  }

  function collect(container) {
    const g = (key) => container.querySelector('#f-' + key).value.trim();
    const b = {
      name: g('name'),
      alias: g('alias'),
      address: g('address'),
      area: g('area'),
      metro: { line: g('metroLine'), station: g('metroStation'), distance: g('metroDistance') },
      builtYear: g('builtYear'),
      floors: g('floors'),
      developer: g('developer'),
      property: { company: g('propertyCompany'), fee: g('propertyFee') },
      acTime: g('acTime'),
      elevators: g('elevators'),
      totalArea: g('totalArea'),
      floorArea: g('floorArea'),
      floorHeight: g('floorHeight'),
      load: g('load'),
      rentRange: g('rentRange'),
      deposit: g('deposit'),
      freePeriod: g('freePeriod'),
      units: g('units').split('\n').map(s => s.trim()).filter(Boolean),
      vacancy: g('vacancy'),
      parking: g('parking'),
      facilities: g('facilities'),
      tenants: g('tenants'),
      commission: g('commission'),
      tags: g('tags').split(/[,，]/).map(s => s.trim()).filter(Boolean),
      status: g('status') || '正常',
      images: tempImages.slice(),
      publicNote: g('publicNote'),
      privateNote: g('privateNote'),
    };
    return b;
  }

  function save(container) {
    const b = collect(container);
    // 校验
    const requiredInput = container.querySelector('[data-required="1"]');
    if (requiredInput && !requiredInput.value.trim()) {
      App.toast('请填写楼盘名称');
      requiredInput.focus();
      return;
    }
    if (!b.name) { App.toast('请填写楼盘名称'); return; }

    // 保留坐标（编辑时）
    if (editingId) {
      const old = Store.getById(editingId);
      if (old) { b.lng = old.lng; b.lat = old.lat; }
    }

    if (editingId) {
      Store.update(editingId, b);
      App.toast('已保存');
      App.showDetail(editingId);
    } else {
      const added = Store.add(b);
      App.toast('已新增楼盘');
      App.showDetail(added.id);
    }
  }

  return { mount };
})();

/**
 * 数据管理（导出/导入/清空）—— 独立命名空间，挂到 window 供快捷入口调用
 */
window.DataManager = (() => {
  function exportAll() {
    const json = Store.exportPackage();
    const name = `房源数据包_${new Date().toISOString().slice(0, 10)}.json`;
    Utils.downloadText(name, json);
    App.toast('已导出数据包');
  }

  function importPrompt() {
    App.openModal(`
      <div class="modal-title">导入数据包</div>
      <p style="font-size:14px;color:var(--text-2);margin:0 0 12px;">
        选择 JSON 数据包文件，可选「覆盖」或「合并」方式导入。
      </p>
      <input type="file" id="import-file" accept=".json,application/json" class="form-input" />
      <div class="modal-actions">
        <button class="btn" id="import-cancel">取消</button>
        <button class="btn btn-primary" id="import-merge">合并导入</button>
        <button class="btn btn-danger" id="import-overwrite">覆盖导入</button>
      </div>
    `, () => {
      document.getElementById('import-cancel').addEventListener('click', () => App.closeModal());
      document.getElementById('import-merge').addEventListener('click', () => doImport('merge'));
      document.getElementById('import-overwrite').addEventListener('click', () => {
        App.confirm('确认覆盖导入？', '覆盖将清空当前全部楼盘，替换为数据包内容，不可撤销。', () => doImport('overwrite'));
      });
    });
  }

  function doImport(mode) {
    const fileInput = document.getElementById('import-file');
    const file = fileInput.files && fileInput.files[0];
    if (!file) { App.toast('请先选择 JSON 文件'); return; }
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = Store.importPackage(e.target.result, mode);
      App.closeModal();
      App.toast(result.message);
      if (result.ok) App.showHome();
    };
    reader.readAsText(file);
  }

  function clearAll() {
    App.confirm('⚠️ 危险操作：清空全部数据', '此操作将删除所有楼盘数据且不可恢复。请确认已先导出备份。', () => {
      App.confirm('再次确认：真的要清空吗？', '最后一次提醒，清空后无法找回。', () => {
        Store.clearAll();
        App.toast('已清空全部数据');
        App.showHome();
      });
    });
  }

  return { exportAll, importPrompt, clearAll };
})();
