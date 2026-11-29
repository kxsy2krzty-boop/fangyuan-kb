/**
 * config.js —— 全局配置
 * ★ 更换地图密钥：把下面的 AMAP_KEY 替换成你自己的高德 Web 端 JS API key。
 */

window.CONFIG = {
  // 高德地图 Web 端(JS API) 密钥
  // 申请地址：https://console.amap.com → 应用管理 → 创建应用 → 添加 key（服务平台选「Web端(JS API)」）
  // 留空时地图页会提示未配置，但不影响首页/详情/编辑等其他功能。
  AMAP_KEY: '',

  // 默认中心点（北京朝阳 CBD）
  DEFAULT_CENTER: [116.45, 39.91],
  DEFAULT_ZOOM: 13,

  // 数据存储 key 前缀（一般不用改）
  APP_NAME: '单兵房源知识库',
};
