(function (window) {
  'use strict';

  var SK = window.StreetKings;

  var COLOR_PRICE = 200;
  var PAINT_TYPES = [
    { value: 0, label: '亮光' },
    { value: 1, label: '金属' },
    { value: 2, label: '珠光' },
    { value: 3, label: '哑光' },
    { value: 4, label: '金属质感' },
    { value: 5, label: '镀铬' },
  ];
  var DEFAULT_NEONS = {
    enabled: true,
    color: { r: 0, g: 180, b: 255 },
    sides: { front: true, back: true, left: true, right: true },
  };
  var NEON_SIDE_ROWS = [
    { key: 'front', label: '前' },
    { key: 'back', label: '后' },
    { key: 'left', label: '左' },
    { key: 'right', label: '右' },
  ];

  var state = {
    shopType:    null,
    progression: null,
    selectedMod: null,
    mods:        [],
    colors:      null,
    neons:       null,
    drag:        { active: false, lastX: 0, lastY: 0 },
  };

  var els = {};
  var controllerEnabled = false;
  var controllerGlyphs = SK.controllerGlyphs;

  function fmt(n) {
    return '$' + Math.floor(n).toLocaleString('en-US');
  }

  function resolveEls() {
    els.root       = document.getElementById('viewModShop');
    els.title      = document.getElementById('modshopTitle');
    els.balance    = document.getElementById('modshopBalance');
    els.categories = document.getElementById('modshopCategories');
    els.options    = document.getElementById('modshopOptions');
    els.price      = document.getElementById('modshopPrice');
    els.installNote = document.getElementById('modshopInstallNote');
    els.buy        = document.getElementById('modshopBuy');
    els.install    = document.getElementById('modshopInstall');
    els.close      = document.getElementById('modshopClose');
    els.viewport   = els.root.querySelector('.sk-modshop-viewport');
    els.vehicleLevel = document.getElementById('modshopVehicleLevel');
    els.xpFill = document.getElementById('modshopXpFill');
    els.xpText = document.getElementById('modshopXpText');
    els.unlockSummary = document.getElementById('modshopUnlockSummary');
    els.selectedTitle = document.getElementById('modshopSelectedTitle');
    els.selectedSubtitle = document.getElementById('modshopSelectedSubtitle');
  }

  function clampColorChannel(value) {
    return Math.max(0, Math.min(255, Math.floor(value)));
  }

  function normalizeColor(color) {
    return {
      r: clampColorChannel(color && typeof color.r === 'number' ? color.r : 255),
      g: clampColorChannel(color && typeof color.g === 'number' ? color.g : 255),
      b: clampColorChannel(color && typeof color.b === 'number' ? color.b : 255),
    };
  }

  function getPaintType(color) {
    return color && typeof color.paintType === 'number' ? color.paintType : 0;
  }

  function buildColorPayload(slot, colorEditor, paintTypeControl) {
    var rgb = colorEditor.getColor();
    rgb.slot = slot;
    rgb.paintType = getPaintTypeControlValue(paintTypeControl);
    return rgb;
  }

  function getPaintTypeIndexByValue(value) {
    for (var i = 0; i < PAINT_TYPES.length; i++) {
      if (PAINT_TYPES[i].value === value) return i;
    }
    return 0;
  }

  function getPaintTypeControlValue(control) {
    return parseInt(control.dataset.value || '0', 10);
  }

  function setPaintTypeControlValue(control, value) {
    var index = getPaintTypeIndexByValue(value);
    var type = PAINT_TYPES[index];
    control.dataset.value = String(type.value);
    control.querySelector('.sk-modshop-paint-type-value').textContent = type.label;
  }

  function stepPaintTypeControl(control, direction) {
    var current = getPaintTypeIndexByValue(getPaintTypeControlValue(control));
    var delta = direction === 'right' ? 1 : -1;
    var next = (current + delta + PAINT_TYPES.length) % PAINT_TYPES.length;
    setPaintTypeControlValue(control, PAINT_TYPES[next].value);
    control.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  function createPaintTypeControl(value) {
    var control = document.createElement('button');
    control.type = 'button';
    control.className = 'sk-modshop-paint-type';
    control.dataset.controllerType = 'paint-type';

    var valueEl = document.createElement('span');
    valueEl.className = 'sk-modshop-paint-type-value';

    var arrows = document.createElement('span');
    arrows.className = 'sk-modshop-paint-type-arrows';
    arrows.textContent = '< >';

    control.appendChild(valueEl);
    control.appendChild(arrows);
    setPaintTypeControlValue(control, value);
    control.addEventListener('click', function () {
      stepPaintTypeControl(control, 'right');
    });

    return control;
  }

  function createColorEditor(initialColor, onChange) {
    var color = normalizeColor(initialColor);
    var root = document.createElement('div');
    root.className = 'sk-modshop-color-editor';

    var swatch = document.createElement('div');
    swatch.className = 'sk-modshop-color-swatch';

    var channels = document.createElement('div');
    channels.className = 'sk-modshop-color-channels';

    function applySwatch() {
      swatch.style.background = 'rgb(' + color.r + ',' + color.g + ',' + color.b + ')';
    }

    function emitChange() {
      applySwatch();
      if (onChange) {
        onChange({ r: color.r, g: color.g, b: color.b });
      }
    }

    [
      { key: 'r', label: '红' },
      { key: 'g', label: '绿' },
      { key: 'b', label: '蓝' },
    ].forEach(function (channel) {
      var row = document.createElement('label');
      row.className = 'sk-modshop-color-channel';

      var label = document.createElement('span');
      label.className = 'sk-modshop-color-channel-label';
      label.textContent = channel.label;

      var input = document.createElement('input');
      input.type = 'range';
      input.className = 'sk-modshop-color-range sk-modshop-color-range--' + channel.key;
      input.min = '0';
      input.max = '255';
      input.step = '5';
      input.value = String(color[channel.key]);

      var value = document.createElement('span');
      value.className = 'sk-modshop-color-channel-value';
      value.textContent = String(color[channel.key]);

      input.addEventListener('input', function () {
        color[channel.key] = clampColorChannel(parseInt(input.value, 10));
        value.textContent = String(color[channel.key]);
        emitChange();
      });

      row.appendChild(label);
      row.appendChild(input);
      row.appendChild(value);
      channels.appendChild(row);
    });

    applySwatch();
    root.appendChild(swatch);
    root.appendChild(channels);

    return {
      el: root,
      getColor: function () {
        return { r: color.r, g: color.g, b: color.b };
      },
    };
  }

  function cloneNeons(neons) {
    if (!neons) return null;
    return {
      enabled: true,
      color: { r: neons.color.r, g: neons.color.g, b: neons.color.b },
      sides: {
        front: neons.sides.front,
        back: neons.sides.back,
        left: neons.sides.left,
        right: neons.sides.right,
      },
    };
  }

  function buildDefaultNeons() {
    return cloneNeons(DEFAULT_NEONS);
  }

  function previewNeons(neons) {
    SK.nui.post('modshop:previewNeons', { neons: neons });
  }

  function fmtUnlock(level) {
    return '达到 Lv. ' + level + ' 解锁';
  }

  function fmtPackUnlock(opt) {
    if (opt.packName) {
      return opt.packName + '  ' + fmtUnlock(opt.unlockLevel);
    }
    return fmtUnlock(opt.unlockLevel);
  }

  function fmtCount(n) {
    return Math.floor(n).toLocaleString('en-US');
  }

  function isOpen() {
    return !!els.root && els.root.style.display !== 'none';
  }

  function collectFocusables() {
    var query = '#modshopOptions .sk-modshop-option, ' +
      '#modshopOptions .sk-modshop-color-range, ' +
      '#modshopOptions .sk-modshop-paint-type, ' +
      '#modshopOptions .sk-modshop-color-buy, ' +
      '#modshopOptions .sk-modshop-neon-side, ' +
      '#modshopOptions .sk-modshop-neon-save, ' +
      (controllerEnabled ? '' : '#modshopBuy, ') +
      '#modshopClose';
    var nodes = document.querySelectorAll(query);
    var list = [];
    for (var i = 0; i < nodes.length; i++) {
      if (!controllerNav.isVisible(nodes[i])) continue;
      if (nodes[i].disabled) continue;
      list.push(nodes[i]);
    }
    return list;
  }

  function getPreferredFocusable(list) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].classList && list[i].classList.contains('is-selected')) {
        return list[i];
      }
    }
    for (var j = 0; j < list.length; j++) {
      if (list[j].classList && list[j].classList.contains('is-active')) {
        return list[j];
      }
    }
    return list[0] || null;
  }

  function normalizeBuyButtonText(buttonText) {
    if (!buttonText || buttonText === '安装') {
      return '购买';
    }
    return buttonText;
  }

  function renderBuyButton(buttonText) {
    var resolvedText = normalizeBuyButtonText(buttonText);
    if (controllerEnabled && resolvedText === '购买') {
      els.buy.innerHTML = '<span class="sk-controller-btn-icon" aria-hidden="true">'
        + controllerGlyphs.getHtml('X')
        + '</span><span>购买</span>';
      return;
    }
    els.buy.textContent = resolvedText;
  }

  controllerGlyphs.onChange(function () {
    if (els.buy) {
      renderBuyButton(els.buy.textContent || '购买');
    }
  });

  function getCategoryButtons() {
    return Array.prototype.slice.call(els.categories.querySelectorAll('.sk-modshop-cat'));
  }

  function stepCategory(direction) {
    var buttons = getCategoryButtons();
    if (!buttons.length) return false;

    var currentIndex = -1;
    for (var i = 0; i < buttons.length; i++) {
      if (buttons[i].classList.contains('is-active')) {
        currentIndex = i;
        break;
      }
    }

    if (currentIndex === -1) {
      currentIndex = 0;
    }

    var nextIndex = currentIndex + direction;
    if (nextIndex < 0 || nextIndex >= buttons.length) {
      return true;
    }

    buttons[nextIndex].click();
    return true;
  }

  var controllerNav = SK.controllerFriendly.createNavigator({
    isActive: function () {
      return isOpen();
    },
    onModeChange: function (enabled) {
      controllerEnabled = enabled;
      if (els.root) {
        els.root.classList.toggle('is-controller-nav', enabled);
      }
    },
    getFocusables: function () {
      return collectFocusables();
    },
    getPreferredFocus: function (list) {
      return getPreferredFocusable(list);
    },
    onBack: function () {
      exitShop();
      return true;
    },
    onFocus: function (el) {
      if (controllerEnabled && el.classList.contains('sk-modshop-option')) {
        el.click();
      }
    },
    onDirection: function (direction, el) {
      if (el && el.dataset.controllerType === 'paint-type' && (direction === 'left' || direction === 'right')) {
        return stepPaintTypeControl(el, direction);
      }
      return false;
    },
    onAction: function (action) {
      if (action === 'face_x' && controllerEnabled && els.install.style.display !== 'none' && !els.buy.disabled) {
        onBuyClick();
        return true;
      }
      if (action === 'shoulder_left') {
        return stepCategory(-1);
      }
      if (action === 'shoulder_right') {
        return stepCategory(1);
      }
      return false;
    },
    onAnalog: function (lookX, lookY) {
      if (els.options && Math.abs(lookY) >= 0.01) {
        els.options.scrollTop += lookY * 24;
      }
      if (els.categories && Math.abs(lookX) >= 0.01) {
        els.categories.scrollLeft += lookX * 24;
      }
    }
  });

  function setControllerEnabled(nextEnabled) {
    controllerNav.setEnabled(nextEnabled);
    renderBuyButton(els.buy.textContent || '购买');
  }

  function scheduleControllerRefresh(options) {
    controllerNav.refresh(options);
  }

  function setSelection(title, subtitle) {
    els.selectedTitle.textContent = title;
    els.selectedSubtitle.textContent = subtitle;
  }

  function setInstallState(priceText, noteText, buttonText, disabled) {
    els.price.textContent = priceText || '';
    els.installNote.textContent = noteText || '';
    renderBuyButton(buttonText || '购买');
    els.buy.disabled = !!disabled;
  }

  function refreshProgressionCard() {
    var prog = state.progression;
    if (!prog) {
      els.vehicleLevel.textContent = 'Lv. 1';
      els.xpFill.style.width = '0%';
      els.xpText.textContent = '0 / 0 经验';
      els.unlockSummary.textContent = '0 / 0 已解锁';
      return;
    }

    var levelStart = prog.currentLevelXp || 0;
    var nextXp = prog.nextLevelXp;
    var currentXp = prog.xp || 0;
    var fill = 100;
    var xpLabel = '最高等级';

    if (nextXp != null) {
      var span = Math.max(1, nextXp - levelStart);
      fill = Math.max(0, Math.min(100, ((currentXp - levelStart) / span) * 100));
      xpLabel = fmtCount(currentXp - levelStart) + ' / ' + fmtCount(span) + ' 经验';
    }

    els.vehicleLevel.textContent = 'Lv. ' + prog.level;
    els.xpFill.style.width = fill + '%';
    els.xpText.textContent = xpLabel;
    els.unlockSummary.textContent = fmtCount(prog.unlockedCount || 0) + ' / ' + fmtCount(prog.totalUnlocks || 0) + ' 已解锁';
  }

  function selectColors() {
    SK.nui.post('modshop:previewCategory', {});
    previewNeons(state.neons);
    var cats = els.categories.querySelectorAll('.sk-modshop-cat');
    cats.forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.colorCat === 'true');
    });

    els.install.style.display = 'none';
    state.selectedMod = null;
    setSelection('涂装', '立即应用自定义颜色。外观部件仍需通过车辆经验值解锁。');

    els.options.innerHTML = '';

    [
      { slot: 'primary',   label: '主颜色'   },
      { slot: 'secondary', label: '副颜色' },
    ].forEach(function (row) {
      var current = state.colors[row.slot] || { r: 255, g: 255, b: 255 };
      var paintTypeValue = getPaintType(current);

      var wrap = document.createElement('div');
      wrap.className = 'sk-modshop-color-row';

      var header = document.createElement('div');
      header.className = 'sk-modshop-color-header';

      var label = document.createElement('span');
      label.className   = 'sk-modshop-color-label';
      label.textContent = row.label;

      var controls = document.createElement('div');
      controls.className = 'sk-modshop-color-controls';

      var paintField = document.createElement('div');
      paintField.className = 'sk-modshop-color-field sk-modshop-color-field--finish';

      var paintLabel = document.createElement('span');
      paintLabel.className = 'sk-modshop-color-field-label';
      paintLabel.textContent = '漆面';

      var paintType = createPaintTypeControl(paintTypeValue);

      var colorEditor = createColorEditor(current, function () {
        previewColor();
      });

      function previewColor() {
        SK.nui.post('modshop:previewColor', buildColorPayload(row.slot, colorEditor, paintType));
      }

      paintType.addEventListener('change', previewColor);

      var buyBtn = document.createElement('button');
      buyBtn.className   = 'sk-modshop-color-buy';
      buyBtn.textContent = fmt(COLOR_PRICE);

      buyBtn.addEventListener('click', function () {
        var payload = buildColorPayload(row.slot, colorEditor, paintType);
        buyBtn.disabled = true;
        SK.nui.post('modshop:purchaseColor', payload).done(function (result) {
          buyBtn.disabled = false;
          if (result.ok) {
            els.balance.textContent = fmt(result.balance);
            state.colors[row.slot]  = result.color || payload;
          }
        });
      });

      header.appendChild(label);
      paintField.appendChild(paintLabel);
      paintField.appendChild(paintType);
      controls.appendChild(colorEditor.el);
      wrap.appendChild(header);
      wrap.appendChild(controls);
      wrap.appendChild(paintField);
      wrap.appendChild(buyBtn);
      els.options.appendChild(wrap);
    });

    if (controllerEnabled) {
      scheduleControllerRefresh({ retainCurrent: false });
    }
  }

  function renderNeonControls(mod, neons) {
    var draft = cloneNeons(neons);

    var panel = document.createElement('div');
    panel.className = 'sk-modshop-neon-panel';

    var colorRow = document.createElement('div');
    colorRow.className = 'sk-modshop-neon-color-row';

    var colorLabel = document.createElement('span');
    colorLabel.className = 'sk-modshop-neon-label';
    colorLabel.textContent = '灯光颜色';

    var glowEditor = createColorEditor(draft.color, function (color) {
      draft.color = color;
      previewNeons(draft);
    });

    colorRow.appendChild(colorLabel);
    colorRow.appendChild(glowEditor.el);
    panel.appendChild(colorRow);

    NEON_SIDE_ROWS.forEach(function (side) {
      var row = document.createElement('label');
      row.className = 'sk-modshop-neon-row';

      var label = document.createElement('span');
      label.className = 'sk-modshop-neon-label';
      label.textContent = side.label;

      var toggle = document.createElement('input');
      toggle.type = 'checkbox';
      toggle.className = 'sk-modshop-neon-side';
      toggle.checked = draft.sides[side.key];
      toggle.addEventListener('change', function () {
        draft.sides[side.key] = toggle.checked;
        previewNeons(draft);
      });

      row.appendChild(label);
      row.appendChild(toggle);
      panel.appendChild(row);
    });

    var saveBtn = document.createElement('button');
    saveBtn.className = 'sk-modshop-neon-save';
    saveBtn.textContent = '保存霓虹灯设置';
    saveBtn.addEventListener('click', function () {
      saveBtn.disabled = true;
      SK.nui.post('modshop:updateNeons', { color: draft.color, sides: draft.sides }).done(function (result) {
        saveBtn.disabled = false;
        if (!result.ok) return;
        state.neons = cloneNeons(result.neons);
        mod.neons = cloneNeons(result.neons);
        mod.current = 0;
        selectCategory(mod, 0);
      });
    });

    panel.appendChild(saveBtn);
    els.options.appendChild(panel);
  }

  function clearNeonControls() {
    els.options.querySelectorAll('.sk-modshop-neon-panel').forEach(function (panel) {
      panel.remove();
    });
  }

  function buildOptionButton(mod, opt) {
    var btn = document.createElement('button');
    var status = document.createElement('span');
    var title = document.createElement('span');
    var meta = document.createElement('span');
    var statusText = '可用';
    var subtitle = '安装费用：' + fmt(mod.basePrice);

    btn.className = 'sk-modshop-option';
    if (mod.isNeon && opt.index < 0) {
      subtitle = '从这辆车上移除底盘灯套件。';
    } else if (mod.isNeon) {
      subtitle = '安装底盘灯，然后选择颜色和需要亮起的侧面。';
    }

    if (opt.index === mod.current) {
      btn.classList.add('is-owned');
      statusText = '已安装';
      subtitle = mod.isNeon && opt.index < 0 ? '当前未安装底盘灯套件。' : '已安装在这辆车上。';
    } else if (opt.locked) {
      btn.classList.add('is-locked');
      statusText = '未解锁';
      subtitle = fmtPackUnlock(opt);
    }

    btn.dataset.modType = mod.modType;
    btn.dataset.modIndex = opt.index;

    status.className = 'sk-modshop-option-status';
    status.textContent = statusText;

    title.className = 'sk-modshop-option-title';
    title.textContent = opt.name;

    meta.className = 'sk-modshop-option-meta';
    meta.textContent = subtitle;

    btn.appendChild(status);
    btn.appendChild(title);
    btn.appendChild(meta);

    btn.addEventListener('click', function () {
      els.options.querySelectorAll('.sk-modshop-option').forEach(function (b) {
        b.classList.remove('is-selected');
      });
      clearNeonControls();
      btn.classList.add('is-selected');

      if (opt.locked) {
        setSelection(opt.name, (opt.packName ? opt.packName + '：' : '') + '车辆达到 Lv. ' + opt.unlockLevel + ' 后解锁。多赚取车辆经验值来解锁该部件。');
        setInstallState(fmtPackUnlock(opt), '部件未解锁。继续驾驶并赢得比赛来解锁它。', '未解锁', true);
        return;
      }

      if (mod.isNeon) {
        previewNeons(opt.index >= 0 ? cloneNeons(mod.neons || state.neons) || buildDefaultNeons() : null);
      } else {
        SK.nui.post('modshop:previewMod', { modType: mod.modType, modIndex: opt.index });
      }

      if (opt.index === mod.current) {
        if (mod.isNeon && opt.index >= 0) {
          setSelection(opt.name, '选择底盘灯颜色以及需要亮起的侧面。');
          setInstallState('已安装', '修改颜色或侧面后，请使用“保存霓虹灯设置”。', '已安装', true);
          renderNeonControls(mod, cloneNeons(mod.neons || state.neons) || buildDefaultNeons());
        } else {
          setSelection(opt.name, '目前已安装在你现在的车辆上。');
          setInstallState('已安装', '选择其他选项来预览不同外观。', '已安装', true);
        }
      } else if (mod.isNeon && opt.index < 0) {
        setSelection(opt.name, '从这辆车上移除底盘灯套件。');
        setInstallState('免费', '移除不收取费用。', '移除', false);
      } else if (mod.isNeon) {
        setSelection(opt.name, '安装底盘灯，默认使用蓝色设置。');
        setInstallState(fmt(opt.price), '安装套件，然后调整颜色和侧面。', '安装', false);
      } else {
        setSelection(opt.name, '已解锁，可以安装。');
        setInstallState(fmt(mod.basePrice), '已解锁部件。立即为当前座驾安装。', '安装', false);
      }

      els.buy.dataset.modType = mod.modType;
      els.buy.dataset.modIndex = opt.index;
    });

    return btn;
  }

  function selectCategory(mod, focusIndex) {
    if (!mod.isNeon) {
      previewNeons(state.neons);
      SK.nui.post('modshop:previewCategory', { modType: mod.modType });
    }
    state.selectedMod = mod;
    els.install.style.display = '';
    setSelection(mod.name, mod.options.length + ' 个选项。未解锁部件会明确显示所需的车辆等级。');

    var cats = els.categories.querySelectorAll('.sk-modshop-cat');
    cats.forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.modType === String(mod.modType));
    });

    els.options.innerHTML = '';
    var initialBtn = null;

    mod.options.forEach(function (opt) {
      var btn = buildOptionButton(mod, opt);
      if ((focusIndex !== undefined && opt.index === focusIndex) || (focusIndex === undefined && opt.index === mod.current)) {
        initialBtn = btn;
      }
      els.options.appendChild(btn);
    });

    setInstallState('', '选择部件进行预览。', '安装', true);
    if (!initialBtn) {
      initialBtn = els.options.querySelector('.sk-modshop-option');
    }
    if (initialBtn) {
      initialBtn.click();
    }

    if (controllerEnabled) {
      scheduleControllerRefresh({ retainCurrent: false });
    }
  }

  function openShop(data) {
    state.shopType = data.shopType;
    state.progression = data.vehicleProgression || null;
    state.mods     = data.mods;
    state.colors   = data.colors || null;
    state.neons    = cloneNeons(data.neons);

    els.title.textContent   = data.label;
    els.balance.textContent = fmt(data.balance);
    refreshProgressionCard();

    els.categories.innerHTML = '';

    if (state.colors) {
      var colorBtn = document.createElement('button');
      colorBtn.className        = 'sk-modshop-cat';
      colorBtn.dataset.colorCat = 'true';
      colorBtn.textContent      = '颜色';
      colorBtn.addEventListener('click', selectColors);
      els.categories.appendChild(colorBtn);
    }

    data.mods.forEach(function (mod) {
      var btn = document.createElement('button');
      btn.className       = 'sk-modshop-cat';
      btn.dataset.modType = mod.modType;
      btn.textContent     = mod.name;
      btn.addEventListener('click', function () { selectCategory(mod); });
      els.categories.appendChild(btn);
    });

    if (data.mods.length > 0) {
      selectCategory(data.mods[0]);
    } else if (state.colors) {
      selectColors();
    }

    els.root.style.display = '';
    controllerNav.observeRoot(els.root);
    if (controllerEnabled) {
      scheduleControllerRefresh({ retainCurrent: false });
    }
  }

  function closeShop() {
    els.root.style.display    = 'none';
    els.categories.innerHTML  = '';
    els.options.innerHTML     = '';
    els.install.style.display = '';
    setSelection('选择分类', '选择部件可预览其解锁状态和安装费用。');
    setInstallState('', '', '安装', true);
    state.selectedMod         = null;
    state.colors              = null;
    state.neons               = null;
    state.progression         = null;
    state.drag.active         = false;
    controllerNav.disconnectObserver();
    setControllerEnabled(false);
  }

  function onViewportMouseDown(e) {
    if (e.button !== 0) return;
    state.drag.active = true;
    state.drag.lastX  = e.clientX;
    state.drag.lastY  = e.clientY;
  }

  function onMouseMove(e) {
    if (!state.drag.active) return;
    var dx = e.clientX - state.drag.lastX;
    var dy = e.clientY - state.drag.lastY;
    state.drag.lastX = e.clientX;
    state.drag.lastY = e.clientY;
    SK.nui.post('modshop:cameraRotate', { dx: dx, dy: dy });
  }

  function onMouseUp() {
    state.drag.active = false;
  }

  function onViewportWheel(e) {
    if (els.root.style.display === 'none') return;
    e.preventDefault();
    SK.nui.post('modshop:cameraZoom', {
      delta: e.deltaY > 0 ? 0.35 : -0.35
    });
  }

  function onBuyClick() {
    var modTypeStr = els.buy.dataset.modType;
    var modIndex = parseInt(els.buy.dataset.modIndex, 10);

    els.buy.disabled = true;

    if (modTypeStr === 'neons') {
      SK.nui.post('modshop:purchaseNeons', { enabled: modIndex >= 0 }).done(function (result) {
        if (!result.ok) {
          els.buy.disabled = false;
          return;
        }

        els.balance.textContent = fmt(result.balance);
        state.neons = cloneNeons(result.neons);
        if (state.selectedMod) {
          state.selectedMod.current = modIndex;
          state.selectedMod.neons = cloneNeons(result.neons);
          selectCategory(state.selectedMod, modIndex);
        }
      });
      return;
    }

    var modType = parseInt(modTypeStr, 10);

    SK.nui.post('modshop:purchaseMod', { modType: modType, modIndex: modIndex }).done(function (result) {
      if (!result.ok) {
        if (result.reason === 'locked' && result.unlockLevel) {
          setInstallState(fmtUnlock(result.unlockLevel), '该部件在你的车辆上仍未解锁。', '未解锁', true);
          return;
        }
        els.buy.disabled = false;
        return;
      }

      els.balance.textContent = fmt(result.balance);
      if (state.selectedMod) {
        state.selectedMod.current = modIndex;
        selectCategory(state.selectedMod, modIndex);
      }
    });
  }

  function exitShop() {
    SK.nui.post('modshop:exit');
  }

  $(function () {
    resolveEls();

    els.viewport.addEventListener('mousedown', onViewportMouseDown);
    els.viewport.addEventListener('wheel', onViewportWheel, { passive: false });
    document.addEventListener('mousemove',     onMouseMove);
    document.addEventListener('mouseup',       onMouseUp);

    els.buy.addEventListener('click',  onBuyClick);
    els.close.addEventListener('click', exitShop);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && els.root.style.display !== 'none') {
        exitShop();
      }
    });

    els.root.addEventListener('mousedown', function () {
      setControllerEnabled(false);
    }, true);
    els.root.addEventListener('wheel', function () {
      setControllerEnabled(false);
    }, true);
    document.addEventListener('keydown', function () {
      if (!isOpen()) return;
      setControllerEnabled(false);
    }, true);
  });

  window.addEventListener('message', function (e) {
    var data = e.data;
    if (data.type === 'modshop:open')  openShop(data);
    if (data.type === 'modshop:close') closeShop();
    if (data.type === 'modshop:controllerMode') { setControllerEnabled(!!data.enabled); }
    if (data.type === 'modshop:controllerInput') { controllerNav.handleInput(data.action); }
    if (data.type === 'modshop:controllerAnalog') {
      controllerNav.handleAnalog(
        typeof data.lookX === 'number' ? data.lookX : 0,
        typeof data.lookY === 'number' ? data.lookY : 0
      );
    }
  });

})(window);
