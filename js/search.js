/**
 * search.js —— 搜索与筛选逻辑
 * 职责：全文模糊匹配 + 标签叠加筛选
 */

window.Search = (() => {
  /* ---------- 可筛选标签定义 ----------
   * key: 标签内部标识；label: 展示名
   * 命中规则在 matchTags 里实现
   */
  const TAGS = [
    { key: 'metro', label: '地铁近' },
    { key: 'deco', label: '精装' },
    { key: 'rough', label: '毛坯' },
    { key: 'large', label: '大面积' },
    { key: 'small', label: '小面积' },
    { key: 'high', label: '高楼层' },
    { key: 'vacant', label: '空置中' },
  ];

  /**
   * 判断楼盘是否命中某个标签
   */
  function matchTag(b, tagKey) {
    const metroLine = (b.metro && b.metro.line) || '';
    const metroDist = (b.metro && b.metro.distance) || '';
    const floors = String(b.floors || '');
    const totalArea = String(b.totalArea || '');
    const floorArea = String(b.floorArea || '');
    const units = Array.isArray(b.units) ? b.units.join(' ') : String(b.units || '');
    const vacancy = String(b.vacancy || '');
    const rentRange = String(b.rentRange || '');
    const all = [b.name, b.alias, b.address, b.area, b.developer, b.tenants,
      (b.property && b.property.company) || '', metroLine, metroDist, floors,
      totalArea, floorArea, units, vacancy, rentRange,
      (b.tags || []).join(' ')].join(' ');

    switch (tagKey) {
      case 'metro':
        return /地铁|号线|距离|紧邻/.test(metroLine + metroDist) || (b.tags || []).includes('地铁近');
      case 'deco':
        return /精装|遗留装修|带装修|带家具/.test(all);
      case 'rough':
        return /毛坯/.test(all);
      case 'large':
        return /大|整层|标准层/.test(floorArea + totalArea) || /[34]\d{3}/.test(floorArea);
      case 'small':
        return /小面积|最小户型|142平/.test(all);
      case 'high':
        return /高区|[45]\d层|顶层/.test(floors) || (b.tags || []).includes('高楼层');
      case 'vacant':
        return /空置|可租|待释放|交付/.test(vacancy + units + rentRange) || (b.tags || []).includes('空置中');
      default:
        return false;
    }
  }

  /**
   * 全文模糊匹配：任意字段包含关键词即命中
   * @param {Array} buildings 楼盘数组
   * @param {string} keyword 关键词（可为空）
   * @param {Array<string>} activeTags 已选中标签 key 数组（叠加筛选）
   */
  function filter(buildings, keyword, activeTags = []) {
    const kw = (keyword || '').trim().toLowerCase();
    const tags = activeTags || [];

    return buildings.filter(b => {
      // 关键词：任一字段包含
      if (kw) {
        const haystack = [
          b.name, b.alias, b.address, b.area, b.developer,
          (b.property && b.property.company) || '',
          (b.metro && b.metro.line) || '', (b.metro && b.metro.station) || '',
          b.builtYear, b.floors, b.totalArea, b.floorArea, b.floorHeight,
          b.rentRange, b.parking, b.facilities, b.tenants, b.commission,
          b.publicNote, b.privateNote, b.vacancy,
          (Array.isArray(b.units) ? b.units.join(' ') : (b.units || '')),
          (b.tags || []).join(' '),
        ].join(' ').toLowerCase();
        if (!haystack.includes(kw)) return false;
      }
      // 标签：全部命中（AND）
      for (const t of tags) {
        if (!matchTag(b, t)) return false;
      }
      return true;
    });
  }

  return { TAGS, filter, matchTag };
})();
