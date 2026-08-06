(function (window) {
  'use strict';

  var SK = window.StreetKings;

  // -- Category definitions ----------------------------------------------------

  var GENERAL_DEFS = [
    {
      key: 'nametagsEnabled',
      label: '玩家名牌',
      type: 'toggle',
      def: true,
      group: '通用'
    },
    {
      key: 'controllerGlyphStyle',
      label: '手柄图标',
      type: 'choice',
      def: 'xbox',
      group: 'HUD',
      options: [
        { value: 'xbox', label: 'Xbox' },
        { value: 'ps5', label: 'PS5' }
      ]
    },
    {
      key: 'mapWaypointMode',
      label: '地图导航模式',
      type: 'choice',
      def: 'wholeRoute',
      group: 'HUD',
      options: [
        { value: 'wholeRoute', label: '完整路线' },
        { value: 'nextCheckpoint', label: '下一检查点' }
      ]
    },
    {
      key: 'speedometerStyle',
      label: '速度表样式',
      type: 'choice',
      def: 'analog',
      group: 'HUD',
      options: [
        { value: 'analog', label: '指针式' },
        { value: 'digital', label: '数字式' }
      ]
    },
    {
      key: 'speedometerScale',
      label: '速度表大小',
      type: 'choice',
      def: '100',
      group: 'HUD',
      options: [
        { value: '100', label: '100%' },
        { value: '125', label: '125%' },
        { value: '150', label: '150%' }
      ]
    },
    {
      key: 'speedometerShakeEnabled',
      label: '速度表抖动',
      type: 'toggle',
      def: true,
      group: 'HUD'
    },
    {
      key: 'checkpointSound',
      label: '检查点音效',
      type: 'choice',
      def: '1',
      group: '音频',
      options: [
        { value: 'off', label: 'OFF' },
        { value: '1', label: '1', preview: true },
        { value: '2', label: '2', preview: true },
        { value: '3', label: '3', preview: true },
        { value: '4', label: '4', preview: true }
      ]
    },
    {
      key: 'messageNotificationSound',
      label: '消息通知音效',
      type: 'choice',
      def: '1',
      group: '音频',
      options: [
        { value: 'off', label: 'OFF' },
        { value: '1', label: '1', preview: true },
        { value: '2', label: '2', preview: true },
        { value: '3', label: '3', preview: true },
        { value: '4', label: '4', preview: true }
      ]
    },
    {
      key: 'musicDisabled',
      label: '完全禁用音乐',
      type: 'toggle',
      def: false,
      group: '音乐'
    },
    {
      key: 'soundtrackEnabled',
      label: '启用音乐管理器',
      type: 'toggle',
      def: true,
      group: '音乐',
      soundtrackSub: true
    },
    {
      key: 'soundtrackNowPlayingUiEnabled',
      label: '显示当前播放界面',
      type: 'toggle',
      def: true,
      group: '音乐',
      soundtrackSub: true
    },
    {
      key: 'soundtrackNowPlayingUiAlwaysVisible',
      label: '始终显示当前播放界面',
      type: 'toggle',
      def: false,
      group: '音乐',
      soundtrackSub: true
    }
  ];

  var CAMERA_PRESET_OPTIONS = [
    { key: 'envi', label: "Envi 预设" },
    { key: 'nine', label: "Nine 预设" },
    { key: 'relaxed', label: '轻松' }
  ];

  var currentCameraPresetKey = 'envi';

  var CAMERA_DEFS = [
    { key: 'disableActionCam',          label: '禁用动作镜头',   type: 'toggle',                                    def: false, group: '通用'       },
    { key: 'presetKey',                label: '镜头预设',      type: 'preset'                                                               },
    { key: 'baseFov',                  label: '视野',       type: 'range',  min: 30,    max: 90,   step: 0.5,   def: 45.0,  group: '位置'      },
    { key: 'baseForwardOffset',        label: '距离',            type: 'range',  min: -12,   max: -2,   step: 0.05,  def: -5.05, group: '位置'      },
    { key: 'sideOffset',               label: '侧向偏移',         type: 'range',  min: -2,    max: 2,    step: 0.05,  def: 0.0,   group: '位置'      },
    { key: 'upOffset',                 label: '高度',              type: 'range',  min: 0,     max: 4,    step: 0.05,  def: 1.6,   group: '位置'      },
    { key: 'pivotHeightOffset',        label: '支点高度',        type: 'range',  min: 0,     max: 2,    step: 0.05,  def: 0.9,   group: '位置'      },
    { key: 'velocityBlendRatio',       label: '速度混合',      type: 'range',  min: 0,     max: 1,    step: 0.01,  def: 0.98,  group: '动态'      },
    { key: 'velocityDirSmoothing',     label: '转向延迟',       type: 'range',  min: 0.01,  max: 1.0,  step: 0.01,  def: 0.40,  group: '动态'      },
    { key: 'gForceMultiplier',         label: 'G力效果',      type: 'range',  min: 0,     max: 3,    step: 0.05,  def: 0.6,   group: '动态'      },
    { key: 'lateralEffectMultiplier',  label: '横向摆动',        type: 'range',  min: 0,     max: 3,    step: 0.05,  def: 0.6,   group: '动态'      },
    { key: 'shakeIntensityMultiplier', label: '抖动',               type: 'range',  min: 0,     max: 3,    step: 0.05,  def: 0.6,   group: '动态'      },
    { key: 'lowSpeedEffects',          label: '低速效果',   type: 'range',  min: 0,     max: 100,  step: 5,     def: 15,    group: '动态',     preset: 'envi' },
    { key: 'brakingFovLimit',          label: '制动视野限制',   type: 'range',  min: 1,     max: 30,   step: 0.5,   def: 15.0,  group: '动态',     preset: 'envi' },
    { key: 'gearPullbackEnabled',      label: '换挡后拉',       type: 'toggle',                                    def: true,  group: '换挡后拉' },
    { key: 'gearPullbackStrength',     label: '后拉强度',   type: 'range',  min: 0,     max: 3,    step: 0.05,  def: 2.0,   group: '换挡后拉' },
    { key: 'gearPullbackAttack',       label: '后拉速度',      type: 'range',  min: 0.005, max: 0.15, step: 0.005, def: 0.025, group: '换挡后拉' },
    { key: 'gearPullbackDecay',        label: '后拉衰减',      type: 'range',  min: 0.001, max: 0.05, step: 0.001, def: 0.025, group: '换挡后拉' },
    { key: 'accelSmoothing',           label: '加速平滑',     type: 'range',  min: 0.01,  max: 1,    step: 0.01,  def: 0.25,  group: '速度效果' },
    { key: 'maxSpeedForEffects',       label: '最大速度（效果）', type: 'range',  min: 10,    max: 120,  step: 1,     def: 60.0,  group: '速度效果' },
    { key: 'speedFovMultiplier',       label: '速度视野',           type: 'range',  min: 0,     max: 3,    step: 0.05,  def: 1.0,   group: '速度效果' },
    { key: 'effectInterpolation',      label: '效果插值',       type: 'range',  min: 0.01,  max: 0.5,  step: 0.01,  def: 0.07,  group: '速度效果' },
    { key: 'accelPositionMultiplier',  label: '加速位置',      type: 'range',  min: 0,     max: 5,    step: 0.05,  def: 1.2,   group: '速度效果' },
    { key: 'cameraRollInterpolation',  label: '倾斜插值',         type: 'range',  min: 0.01,  max: 0.5,  step: 0.01,  def: 0.22,  group: '插值' },
    { key: 'cameraPitchInterpolation', label: '俯仰插值',        type: 'range',  min: 0.01,  max: 0.5,  step: 0.01,  def: 0.22,  group: '插值' },
  ];

  var DEBUG_DEFS = [
    { key: 'disablePolice',   label: '禁用警察',                type: 'toggle',                                           def: false, group: '世界'    },
    { key: 'fixVehicle',      label: '修复车辆',                   type: 'button', nuiAction: 'phone:settings:fixVehicle',               group: '车辆'  },
    { key: 'clearWanted',     label: '清除通缉等级',           type: 'button', nuiAction: 'phone:settings:clearWanted',              group: '车辆'  },
    { key: 'ditchCar',        label: '丢弃车辆（步行调试）',   type: 'button', nuiAction: 'phone:settings:ditchCar',                 group: '车辆'  },
    { key: 'visualShop',      label: '传送到改装店',          type: 'button', nuiAction: 'phone:settings:openVisualShop',           group: '传送' },
    { key: 'performanceShop', label: '传送到性能改装店',  type: 'button', nuiAction: 'phone:settings:openPerformanceShop',      group: '传送' },
    { key: 'tunerDealer',     label: '传送到改装车行',  type: 'button', nuiAction: 'phone:settings:openTunerDealership',      group: '传送' },
    { key: 'eventTeleport',   label: '传送到赛事',             type: 'eventTeleport', nuiGet: 'phone:settings:getEventOptions', nuiAction: 'phone:settings:teleportToEvent', group: '传送' },
    { key: 'warpWaypoint',    label: '传送到目的地',              type: 'button', nuiAction: 'phone:settings:warpWaypoint',             group: '传送' },
    { key: 'setVehicleLevel', label: '设置车辆等级', type: 'levelInput', nuiGet: 'phone:settings:getLevelBounds', boundsKey: 'vehicleMaxLevel', nuiAction: 'phone:settings:setVehicleLevel', group: '进度' },
    { key: 'setDriverLevel',  label: '设置车手等级',  type: 'levelInput', nuiGet: 'phone:settings:getLevelBounds', boundsKey: 'playerMaxLevel',  nuiAction: 'phone:settings:setPlayerLevel',  group: '进度' },
    { key: 'grantGearCoins',  label: '发放 1000 GearCoins',           type: 'button', nuiAction: 'phone:settings:grantCosmeticCurrency',           group: '经济'  },
    { key: 'deleteSave',      label: '删除当前存档',           type: 'button', nuiAction: 'phone:settings:deleteSave',   danger: true, group: '数据'   },
  ];

  var ALL_CATEGORIES = [
    { id: 'general', label: '通用', defs: GENERAL_DEFS, nuiGet: 'phone:settings:getGeneralConfig', nuiSet: 'phone:settings:setGeneralValue' },
    { id: 'camera', label: '镜头', defs: CAMERA_DEFS, nuiGet: 'phone:settings:getConfig', nuiSet: 'phone:settings:setCameraValue', nuiReset: 'phone:settings:resetCameraDefaults' },
    { id: 'debug',  label: '调试',  defs: DEBUG_DEFS,  adminOnly: true, nuiSet: 'phone:settings:setDebugToggle' },
  ];

  var visibleCategories = [ALL_CATEGORIES[0]];
  var activeCategoryId = ALL_CATEGORIES[0].id;
  var pendingControllerFocus = null;

  // -- Helpers -----------------------------------------------------------------

  function fmtValue(val, step) {
    if (typeof val === 'boolean') return '';
    var decimals = step < 0.01 ? 3 : step < 0.1 ? 2 : step < 1 ? 1 : 0;
    return parseFloat(val).toFixed(decimals);
  }

  function setSliderFill(slider) {
    var min = parseFloat(slider.min);
    var max = parseFloat(slider.max);
    var val = parseFloat(slider.value);
    var pct = max === min ? 0 : ((val - min) / (max - min)) * 100;
    slider.style.setProperty('--fill', pct + '%');
  }

  function isControllerMode() {
    return !!(window.SKPhone && window.SKPhone.isControllerMode && window.SKPhone.isControllerMode());
  }

  function rememberControllerFocus(key, value) {
    pendingControllerFocus = {
      key: key,
      value: value == null ? null : String(value)
    };
  }

  function restoreControllerFocus(panel) {
    if (!isControllerMode() || !pendingControllerFocus || !panel) {
      return;
    }

    var target = null;
    if (pendingControllerFocus.value !== null) {
      target = panel.querySelector(
        '[data-key="' + pendingControllerFocus.key + '"] [data-choice-value="' + pendingControllerFocus.value + '"]'
      );
    }
    if (!target) {
      target = panel.querySelector('[data-key="' + pendingControllerFocus.key + '"]');
    }
    if (!target) {
      return;
    }

    window.SKPhone.focusControllerElement(target);
  }

  // -- Render ------------------------------------------------------------------

  function buildRangeItem(def, nuiSet) {
    var item = document.createElement('div');
    item.className = 'phone-settings-item';
    item.dataset.key = def.key;
    item.dataset.controllerFocusable = 'true';
    item.dataset.controllerType = 'range';

    var top = document.createElement('div');
    top.className = 'phone-settings-item-top';

    var label = document.createElement('span');
    label.className = 'phone-settings-label';
    label.textContent = def.label;

    var valEl = document.createElement('span');
    valEl.className = 'phone-settings-value';
    valEl.textContent = fmtValue(def.def, def.step);

    top.appendChild(label);
    top.appendChild(valEl);

    var slider = document.createElement('input');
    slider.type = 'range';
    slider.className = 'phone-settings-slider';
    slider.min   = def.min;
    slider.max   = def.max;
    slider.step  = def.step;
    slider.value = def.def;
    slider.dataset.controllerSkip = 'true';
    setSliderFill(slider);

    slider.addEventListener('input', function () {
      var v = parseFloat(slider.value);
      valEl.textContent = fmtValue(v, def.step);
      setSliderFill(slider);
      SK.nui.post(nuiSet, { key: def.key, value: v });
    });

    item.appendChild(top);
    item.appendChild(slider);
    return item;
  }

  function buildToggleItem(def, nuiSet, cat) {
    var item = document.createElement('div');
    item.className = 'phone-settings-item';
    item.dataset.key = def.key;
    item.dataset.controllerFocusable = 'true';
    item.dataset.controllerType = 'toggle';
    if (def.soundtrackSub) { item.dataset.soundtrackSub = 'true'; }

    var row = document.createElement('div');
    row.className = 'phone-settings-toggle-row';

    var label = document.createElement('span');
    label.className = 'phone-settings-label';
    label.textContent = def.label;

    var toggleWrap = document.createElement('label');
    toggleWrap.className = 'phone-settings-toggle';

    var checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = !!def.def;
    checkbox.dataset.controllerSkip = 'true';

    var track = document.createElement('span');
    track.className = 'phone-settings-toggle-track';

    checkbox.addEventListener('change', function () {
      SK.nui.post(nuiSet, { key: def.key, value: checkbox.checked }).done(function (cfg) {
        if (cfg && cat) { applyValues(cat, cfg); }
      });
    });

    toggleWrap.appendChild(checkbox);
    toggleWrap.appendChild(track);

    row.appendChild(label);
    row.appendChild(toggleWrap);
    item.appendChild(row);
    return item;
  }

  function buildButtonItem(def) {
    var btn = document.createElement('button');
    btn.className = 'phone-settings-action-btn' + (def.danger ? ' phone-settings-action-btn--danger' : '');
    btn.textContent = def.label;
    btn.addEventListener('click', function () {
      btn.disabled = true;
      SK.nui.post(def.nuiAction).always(function () {
        btn.disabled = false;
      });
    });
    return btn;
  }

  function buildPresetItem(def, cat) {
    var item = document.createElement('div');
    item.className = 'phone-settings-item';
    item.dataset.key = def.key;

    var label = document.createElement('span');
    label.className = 'phone-settings-label';
    label.textContent = def.label;

    var row = document.createElement('div');
    row.className = 'phone-settings-preset-row';

    CAMERA_PRESET_OPTIONS.forEach(function (option) {
      var btn = document.createElement('button');
      btn.className = 'phone-settings-preset-btn' + (option.key === currentCameraPresetKey ? ' is-active' : '');
      btn.textContent = option.label;
      btn.dataset.presetKey = option.key;
      btn.addEventListener('click', function () {
        rememberControllerFocus(def.key, option.key);
        SK.nui.post('phone:settings:setCameraPreset', { presetKey: option.key }).done(function (cfg) {
          currentCameraPresetKey = cfg.presetKey;
          buildPanel(cat);
          applyValues(cat, cfg);
        });
      });
      row.appendChild(btn);
    });

    item.appendChild(label);
    item.appendChild(row);
    return item;
  }

  function setChoiceButtonsActive(item, value) {
    item.querySelectorAll('[data-choice-value]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.choiceValue === String(value));
    });
  }

  function buildChoiceItem(def, nuiSet) {
    var item = document.createElement('div');
    item.className = 'phone-settings-item';
    item.dataset.key = def.key;

    var label = document.createElement('span');
    label.className = 'phone-settings-label';
    label.textContent = def.label;

    var row = document.createElement('div');
    row.className = 'phone-settings-preset-row';

    def.options.forEach(function (option) {
      var btn = document.createElement('button');
      btn.className = 'phone-settings-preset-btn' + (option.value === def.def ? ' is-active' : '');
      btn.textContent = option.label;
      btn.dataset.choiceValue = option.value;
      btn.addEventListener('click', function () {
        rememberControllerFocus(def.key, option.value);
        SK.nui.post(nuiSet, {
          key: def.key,
          value: option.value,
          preview: option.preview === true
        }).done(function (cfg) {
          setChoiceButtonsActive(item, cfg[def.key]);
        });
      });
      row.appendChild(btn);
    });

    item.appendChild(label);
    item.appendChild(row);
    return item;
  }

  function setEventTeleportOptions(select, options) {
    select.innerHTML = '';

    if (!options.length) {
      var emptyOption = document.createElement('option');
      emptyOption.value = '';
      emptyOption.textContent = '暂无可用赛事';
      select.appendChild(emptyOption);
      select.disabled = true;
      return;
    }

    options.forEach(function (entry) {
      var option = document.createElement('option');
      option.value = entry.id;
      option.textContent = entry.label;
      select.appendChild(option);
    });

    select.disabled = false;
  }

  function buildEventTeleportItem(def) {
    var item = document.createElement('div');
    item.className = 'phone-settings-item';

    var top = document.createElement('div');
    top.className = 'phone-settings-item-top';

    var label = document.createElement('span');
    label.className = 'phone-settings-label';
    label.textContent = def.label;

    top.appendChild(label);

    var row = document.createElement('div');
    row.className = 'phone-settings-event-row';

    var select = document.createElement('select');
    select.className = 'phone-settings-select';
    select.disabled = true;

    var loadingOption = document.createElement('option');
    loadingOption.value = '';
    loadingOption.textContent = '正在加载赛事…';
    select.appendChild(loadingOption);

    var btn = document.createElement('button');
    btn.className = 'phone-settings-event-btn';
    btn.textContent = '传送';
    btn.disabled = true;
    btn.addEventListener('click', function () {
      btn.disabled = true;
      SK.nui.post(def.nuiAction, { eventId: select.value }).always(function () {
        btn.disabled = select.disabled;
      });
    });

    SK.nui.post(def.nuiGet).done(function (data) {
      setEventTeleportOptions(select, data.events);
      btn.disabled = select.disabled;
    }).fail(function () {
      setEventTeleportOptions(select, []);
      btn.disabled = true;
    });

    row.appendChild(select);
    row.appendChild(btn);
    item.appendChild(top);
    item.appendChild(row);
    return item;
  }

  function buildLevelInputItem(def) {
    var item = document.createElement('div');
    item.className = 'phone-settings-item';

    var top = document.createElement('div');
    top.className = 'phone-settings-item-top';

    var label = document.createElement('span');
    label.className = 'phone-settings-label';
    label.textContent = def.label;
    top.appendChild(label);

    var row = document.createElement('div');
    row.className = 'phone-settings-event-row';

    var input = document.createElement('input');
    input.type = 'number';
    input.className = 'phone-settings-select';
    input.min = 1;
    input.max = 1;
    input.value = 1;
    input.step = 1;
    input.disabled = true;

    var btn = document.createElement('button');
    btn.className = 'phone-settings-event-btn';
    btn.textContent = '设置';
    btn.disabled = true;

    btn.addEventListener('click', function () {
      var level = Math.round(parseFloat(input.value));
      level = Math.max(parseInt(input.min, 10), Math.min(parseInt(input.max, 10), level));
      btn.disabled = true;
      SK.nui.post(def.nuiAction, { level: level }).always(function () {
        btn.disabled = false;
      });
    });

    SK.nui.post(def.nuiGet).done(function (bounds) {
      if (!bounds || !bounds.ok) { return; }
      input.max = bounds[def.boundsKey];
      input.disabled = false;
      btn.disabled = false;
    });

    row.appendChild(input);
    row.appendChild(btn);
    item.appendChild(top);
    item.appendChild(row);
    return item;
  }

  function buildGroupLabel(text) {
    var el = document.createElement('div');
    el.className = 'phone-settings-group-label';
    el.textContent = text;
    return el;
  }

  // Build the panel structure immediately — no server data needed yet.
  function buildPanel(cat) {
    var panel = document.getElementById('settingsPanel');
    var defs = cat.id === 'camera'
      ? cat.defs.filter(function (def) { return !def.preset || def.preset === currentCameraPresetKey; })
      : cat.defs;
    panel.innerHTML = '';

    var lastGroup = null;
    defs.forEach(function (def) {
      if (def.group && def.group !== lastGroup) {
        lastGroup = def.group;
        panel.appendChild(buildGroupLabel(def.group));
      }

      var el;
      if (def.type === 'button')         { el = buildButtonItem(def); }
      else if (def.type === 'preset')    { el = buildPresetItem(def, cat); }
      else if (def.type === 'choice')    { el = buildChoiceItem(def, cat.nuiSet); }
      else if (def.type === 'eventTeleport') { el = buildEventTeleportItem(def); }
      else if (def.type === 'levelInput') { el = buildLevelInputItem(def); }
      else if (def.type === 'toggle')    { el = buildToggleItem(def, cat.nuiSet, cat); }
      else                               { el = buildRangeItem(def, cat.nuiSet); }
      panel.appendChild(el);
    });

    if (cat.nuiReset) {
      var resetBtn = document.createElement('button');
      resetBtn.className = 'phone-settings-reset';
      resetBtn.textContent = '恢复默认设置';
      resetBtn.addEventListener('click', function () {
        SK.nui.post(cat.nuiReset).done(function (cfg) {
          applyValues(cat, cfg);
        });
      });
      panel.appendChild(resetBtn);
    }
  }

  // Once we have server values, push them into the already-rendered controls.
  function applyValues(cat, cfg) {
    var panel = document.getElementById('settingsPanel');
    if (cat.id === 'camera' && cfg.presetKey) {
      if (currentCameraPresetKey !== cfg.presetKey) {
        currentCameraPresetKey = cfg.presetKey;
        buildPanel(cat);
        panel = document.getElementById('settingsPanel');
      } else {
        currentCameraPresetKey = cfg.presetKey;
      }

      panel.querySelectorAll('[data-preset-key]').forEach(function (btn) {
        btn.classList.toggle('is-active', btn.dataset.presetKey === currentCameraPresetKey);
      });
    }

    cat.defs.forEach(function (def) {
      var val = cfg[def.key];
      if (val === undefined || val === null) { return; }
      var item = panel.querySelector('[data-key="' + def.key + '"]');
      if (!item) { return; }
      if (def.type === 'toggle') {
        var cb = item.querySelector('input[type=checkbox]');
        if (cb) { cb.checked = !!val; }
      } else if (def.type === 'choice') {
        setChoiceButtonsActive(item, val);
      } else {
        var slider = item.querySelector('input[type=range]');
        var valEl  = item.querySelector('.phone-settings-value');
        if (slider) { slider.value = val; setSliderFill(slider); }
        if (valEl)  { valEl.textContent = fmtValue(parseFloat(val), def.step); }
      }
    });

    if (cfg.musicDisabled !== undefined) {
      var subDisabled = !!cfg.musicDisabled;
      panel.querySelectorAll('[data-soundtrack-sub]').forEach(function (item) {
        item.style.opacity = subDisabled ? '0.4' : '';
        item.style.pointerEvents = subDisabled ? 'none' : '';
      });
    }

    restoreControllerFocus(panel);
  }

  function selectCategory(cat) {
    activeCategoryId = cat.id;
    document.getElementById('settingsPanel').innerHTML = '';
    if (cat.nuiGet) {
      SK.nui.post(cat.nuiGet).done(function (cfg) {
        buildPanel(cat);
        applyValues(cat, cfg);
      }).fail(function () {
        buildPanel(cat);
      });
    } else {
      buildPanel(cat);
    }
  }

  function renderCats(activeCat) {
    var catsEl = document.getElementById('settingsCats');
    catsEl.innerHTML = '';

    visibleCategories.forEach(function (cat) {
      var btn = document.createElement('button');
      btn.className = 'phone-settings-cat' + (cat.id === activeCat.id ? ' is-active' : '');
      btn.textContent = cat.label;
      btn.addEventListener('click', function () {
        document.querySelectorAll('.phone-settings-cat').forEach(function (b) {
          b.classList.remove('is-active');
        });
        btn.classList.add('is-active');
        selectCategory(cat);
      });
      catsEl.appendChild(btn);
    });
  }

  // -- App registration --------------------------------------------------------

  window.SKPhone.registerApp('Settings', function () {
    var firstCat = ALL_CATEGORIES[0];

    SK.nui.post('phone:settings:isAdmin').done(function (res) {
      visibleCategories = ALL_CATEGORIES.filter(function (c) {
        return !c.adminOnly || res.admin;
      });
      for (var i = 0; i < visibleCategories.length; i++) {
        if (visibleCategories[i].id === activeCategoryId) {
          firstCat = visibleCategories[i];
          break;
        }
      }
      renderCats(firstCat);
      selectCategory(firstCat);
    }).fail(function () {
      visibleCategories = ALL_CATEGORIES.filter(function (c) { return !c.adminOnly; });
      for (var i = 0; i < visibleCategories.length; i++) {
        if (visibleCategories[i].id === activeCategoryId) {
          firstCat = visibleCategories[i];
          break;
        }
      }
      renderCats(firstCat);
      selectCategory(firstCat);
    });
  });

})(window);
