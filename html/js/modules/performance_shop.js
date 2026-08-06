(function (window) {
  'use strict';

  var SK = window.StreetKings;

  var state = {
    progression: null,
    selectedMod: null,
    mods: [],
    drag: { active: false, lastX: 0, lastY: 0 },
  };

  var els = {};
  var controllerEnabled = false;
  var controllerGlyphs = SK.controllerGlyphs;

  function fmt(n) {
    return '$' + Math.floor(n).toLocaleString('en-US');
  }

  function fmtCount(n) {
    return Math.floor(n).toLocaleString('en-US');
  }

  function fmtUnlock(level) {
    return 'Lv. ' + level + ' 解锁';
  }

  function isOpen() {
    return !!els.root && els.root.style.display !== 'none';
  }

  function collectFocusables() {
    var query = '#perfshopOptions .sk-perfshop-option, ' +
      (controllerEnabled ? '' : '#perfshopBuy, ') +
      '#perfshopClose';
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
    if (!buttonText || buttonText === 'Install') {
      return 'Purchase';
    }
    return buttonText;
  }

  function renderBuyButton(buttonText) {
    var resolvedText = normalizeBuyButtonText(buttonText);
    if (controllerEnabled && resolvedText === 'Purchase') {
      els.buy.innerHTML = '<span class="sk-controller-btn-icon" aria-hidden="true">'
        + controllerGlyphs.getHtml('X')
        + '</span><span>Purchase</span>';
      return;
    }
    els.buy.textContent = resolvedText;
  }

  controllerGlyphs.onChange(function () {
    if (els.buy) {
      renderBuyButton(els.buy.textContent || 'Purchase');
    }
  });

  function getCategoryButtons() {
    return Array.prototype.slice.call(els.categories.querySelectorAll('.sk-perfshop-cat'));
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
      if (controllerEnabled && el.classList.contains('sk-perfshop-option')) {
        el.click();
      }
    },
    onAction: function (action) {
      if (action === 'face_x' && controllerEnabled && !els.buy.disabled) {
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
    renderBuyButton(els.buy.textContent || 'Purchase');
  }

  function scheduleControllerRefresh(options) {
    controllerNav.refresh(options);
  }

  function resolveEls() {
    els.root = document.getElementById('viewPerformanceShop');
    els.title = document.getElementById('perfshopTitle');
    els.balance = document.getElementById('perfshopBalance');
    els.categories = document.getElementById('perfshopCategories');
    els.options = document.getElementById('perfshopOptions');
    els.price = document.getElementById('perfshopPrice');
    els.installNote = document.getElementById('perfshopInstallNote');
    els.buy = document.getElementById('perfshopBuy');
    els.install = document.getElementById('perfshopInstall');
    els.close = document.getElementById('perfshopClose');
    els.viewport = els.root.querySelector('.sk-perfshop-viewport');
    els.vehicleLevel = document.getElementById('perfshopVehicleLevel');
    els.xpFill = document.getElementById('perfshopXpFill');
    els.xpText = document.getElementById('perfshopXpText');
    els.unlockSummary = document.getElementById('perfshopUnlockSummary');
    els.selectedTitle = document.getElementById('perfshopSelectedTitle');
    els.selectedSubtitle = document.getElementById('perfshopSelectedSubtitle');
  }

  function setSelection(title, subtitle) {
    els.selectedTitle.textContent = title;
    els.selectedSubtitle.textContent = subtitle;
  }

  function setInstallState(priceText, noteText, buttonText, disabled) {
    els.price.textContent = priceText || '';
    els.installNote.textContent = noteText || '';
    renderBuyButton(buttonText || 'Purchase');
    els.buy.disabled = !!disabled;
  }

  function getOptionPrice(mod, opt) {
    if (opt && typeof opt.price === 'number') {
      return opt.price;
    }
    return mod.basePrice;
  }

  function refreshProgressionCard() {
    var prog = state.progression;
    if (!prog) {
      els.vehicleLevel.textContent = 'Lv. 1';
      els.xpFill.style.width = '0%';
      els.xpText.textContent = '0 / 0 XP';
      els.unlockSummary.textContent = '0 / 0 已解锁';
      return;
    }

    var levelStart = prog.currentLevelXp || 0;
    var nextXp = prog.nextLevelXp;
    var currentXp = prog.xp || 0;
    var fill = 100;
    var xpLabel = '已满级';

    if (nextXp != null) {
      var span = Math.max(1, nextXp - levelStart);
      fill = Math.max(0, Math.min(100, ((currentXp - levelStart) / span) * 100));
      xpLabel = fmtCount(currentXp - levelStart) + ' / ' + fmtCount(span) + ' XP';
    }

    els.vehicleLevel.textContent = 'Lv. ' + prog.level;
    els.xpFill.style.width = fill + '%';
    els.xpText.textContent = xpLabel;
    els.unlockSummary.textContent = fmtCount(prog.unlockedCount || 0) + ' / ' + fmtCount(prog.totalUnlocks || 0) + ' 已解锁';
  }

  function buildOptionButton(mod, opt) {
    var btn = document.createElement('button');
    var stage = document.createElement('span');
    var title = document.createElement('span');
    var meta = document.createElement('span');
    var tag = document.createElement('span');
    var stageText;
    if (mod.isGearbox) {
      var gearboxStageLabels = { '-1': '自动挡', '0': '新手', '1': '专家' };
      stageText = gearboxStageLabels[String(opt.index)] || '自动挡';
    } else if (mod.isNitrous) {
      var nitrousStageLabels = { '-1': '原厂', '0': '1 级', '1': '2 级', '2': '3 级' };
      stageText = nitrousStageLabels[String(opt.index)] || '原厂';
    } else {
      stageText = opt.index < 0 ? '原厂' : '阶段 ' + (opt.index + 1);
    }
    var optionPrice = getOptionPrice(mod, opt);
    var metaText = (mod.isGearbox && opt.index < 0) ? '移除并恢复自动挡。' : '安装费用：' + fmt(optionPrice);
    if (mod.isNitrous && opt.index < 0) {
      metaText = '移除氮气套件。';
    }
    var tagText = '就绪';

    btn.className = 'sk-perfshop-option';
    if (opt.index === mod.current) {
      btn.classList.add('is-owned');
      metaText = '已安装在此车辆上。';
      tagText = '已安装';
    } else if (opt.locked) {
      btn.classList.add('is-locked');
      metaText = fmtUnlock(opt.unlockLevel);
      tagText = '已锁定';
    }

    btn.dataset.modType = mod.modType;
    btn.dataset.modIndex = opt.index;

    stage.className = 'sk-perfshop-option-stage';
    stage.textContent = stageText;

    title.className = 'sk-perfshop-option-title';
    title.textContent = opt.name;

    meta.className = 'sk-perfshop-option-meta';
    meta.textContent = metaText;

    tag.className = 'sk-perfshop-option-tag';
    tag.textContent = tagText;

    btn.appendChild(stage);
    btn.appendChild(title);
    btn.appendChild(meta);
    btn.appendChild(tag);

    btn.addEventListener('click', function () {
      els.options.querySelectorAll('.sk-perfshop-option').forEach(function (node) {
        node.classList.remove('is-selected');
      });
      btn.classList.add('is-selected');

      if (opt.locked) {
        setSelection(opt.name, '需要车辆等级 ' + opt.unlockLevel + ' 才能安装该改装阶段。');
        setInstallState(fmtUnlock(opt.unlockLevel), '阶段已锁定，赚取更多车辆经验值来解锁。', '已锁定', true);
        return;
      }

      if (!mod.isGearbox && !mod.isNitrous) {
        SK.nui.post('perfshop:previewMod', { modType: mod.modType, modIndex: opt.index });
      }

      if (opt.index === mod.current) {
        setSelection(opt.name, '该改装阶段已装备在你当前激活的车辆上。');
        setInstallState('已安装', '选择其他阶段以预览不同配置。', '已安装', true);
      } else if (mod.isGearbox && opt.index < 0) {
        setSelection(opt.name, '移除手动变速箱并恢复自动挡。');
        setInstallState('免费', '移除无需任何费用。', '移除', false);
      } else if (mod.isNitrous && opt.index < 0) {
        setSelection(opt.name, '移除已安装的氮气系统。');
        setInstallState('免费', '移除无需任何费用。', '移除', false);
      } else {
        var subtitle;
        if (mod.isGearbox) {
          subtitle = opt.index === 0
            ? '新手手动挡——换挡时机宽松，不会熄火。'
            : '专家手动挡——需要离合操作，低转速时发动机可能熄火。';
        } else if (mod.isNitrous) {
          subtitle = [
            '入门级气瓶，增压时间较短。',
            '更大容量的气瓶，增压时间更长。',
            '最大容量的气瓶，增压时间最长。'
          ][opt.index];
        } else {
          subtitle = mod.name + ' 升级已就绪，可立即安装。';
        }
        setSelection(opt.name, subtitle);
        setInstallState(fmt(optionPrice), '将此升级安装到你的当前车辆上。', 'Install', false);
      }

      els.buy.dataset.modType = mod.modType;
      els.buy.dataset.modIndex = opt.index;
    });

    return btn;
  }

  function selectCategory(mod, focusIndex) {
    state.selectedMod = mod;
    setSelection(mod.name, mod.options.length + ' 个改装阶段可供选择。');
    setInstallState('', '选择一个阶段进行预览。', 'Install', true);

    els.categories.querySelectorAll('.sk-perfshop-cat').forEach(function (btn) {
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

    if (!initialBtn) {
      initialBtn = els.options.querySelector('.sk-perfshop-option');
    }
    if (initialBtn) {
      initialBtn.click();
    }

    if (controllerEnabled) {
      scheduleControllerRefresh({ retainCurrent: false });
    }
  }

  function openShop(data) {
    state.progression = data.vehicleProgression || null;
    state.mods = data.mods || [];

    els.title.textContent = data.label;
    els.balance.textContent = fmt(data.balance);
    refreshProgressionCard();

    els.categories.innerHTML = '';
    els.options.innerHTML = '';
    setSelection('选择类别', '选择一个改装阶段以预览安装费用和解锁状态。');
    setInstallState('', '选择一个阶段进行预览。', 'Install', true);

    state.mods.forEach(function (mod) {
      var btn = document.createElement('button');
      var name = document.createElement('span');

      btn.className = 'sk-perfshop-cat';
      btn.dataset.modType = mod.modType;

      name.className = 'sk-perfshop-cat-name';
      name.textContent = mod.name;

      btn.appendChild(name);
      btn.addEventListener('click', function () {
        selectCategory(mod);
      });
      els.categories.appendChild(btn);
    });

    if (state.mods.length) {
      selectCategory(state.mods[0]);
    }

    els.root.style.display = '';
    controllerNav.observeRoot(els.root);
    if (controllerEnabled) {
      scheduleControllerRefresh({ retainCurrent: false });
    }
  }

  function closeShop() {
    els.root.style.display = 'none';
    els.categories.innerHTML = '';
    els.options.innerHTML = '';
    setSelection('选择类别', '选择一个改装阶段以预览安装费用和解锁状态。');
    setInstallState('', '选择一个阶段进行预览。', 'Install', true);
    state.progression = null;
    state.selectedMod = null;
    state.mods = [];
    state.drag.active = false;
    controllerNav.disconnectObserver();
    setControllerEnabled(false);
  }

  function onViewportMouseDown(e) {
    if (e.button !== 0) return;
    state.drag.active = true;
    state.drag.lastX = e.clientX;
    state.drag.lastY = e.clientY;
  }

  function onMouseMove(e) {
    if (!state.drag.active) return;
    var dx = e.clientX - state.drag.lastX;
    var dy = e.clientY - state.drag.lastY;
    state.drag.lastX = e.clientX;
    state.drag.lastY = e.clientY;
    SK.nui.post('perfshop:cameraRotate', { dx: dx, dy: dy });
  }

  function onMouseUp() {
    state.drag.active = false;
  }

  var GEARBOX_INDEX_TO_TYPE = { '-1': 'none', '0': 'beginner', '1': 'expert' };
  var NITROUS_INDEX_TO_TYPE = { '-1': 'none', '0': 'street', '1': 'sport', '2': 'race' };

  function onBuyClick() {
    var modTypeStr = els.buy.dataset.modType;
    var modIndex = parseInt(els.buy.dataset.modIndex, 10);

    if (modTypeStr === 'gearbox') {
      els.buy.disabled = true;
      var gearboxType = GEARBOX_INDEX_TO_TYPE[String(modIndex)] || 'none';
      SK.nui.post('perfshop:purchaseGearbox', { type: gearboxType }).done(function (result) {
        if (!result.ok) {
          els.buy.disabled = false;
          return;
        }
        els.balance.textContent = fmt(result.balance);
        if (state.selectedMod) {
          state.selectedMod.current = modIndex;
          selectCategory(state.selectedMod, modIndex);
        }
      });
      return;
    }

    if (modTypeStr === 'nitrous') {
      els.buy.disabled = true;
      var nitrousType = NITROUS_INDEX_TO_TYPE[String(modIndex)] || 'none';
      SK.nui.post('perfshop:purchaseNitrous', { type: nitrousType }).done(function (result) {
        if (!result.ok) {
          if (result.reason === 'locked' && result.unlockLevel) {
            setInstallState(fmtUnlock(result.unlockLevel), '该阶段对你的车辆仍处于锁定状态。', '已锁定', true);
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
      return;
    }

    var modType = parseInt(modTypeStr, 10);
    els.buy.disabled = true;

    SK.nui.post('perfshop:purchaseMod', { modType: modType, modIndex: modIndex }).done(function (result) {
      if (!result.ok) {
        if (result.reason === 'locked' && result.unlockLevel) {
          setInstallState(fmtUnlock(result.unlockLevel), '该阶段对你的车辆仍处于锁定状态。', '已锁定', true);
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
    SK.nui.post('perfshop:exit');
  }

  $(function () {
    resolveEls();

    els.viewport.addEventListener('mousedown', onViewportMouseDown);
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);

    els.buy.addEventListener('click', onBuyClick);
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
    if (data.type === 'perfshop:open') openShop(data);
    if (data.type === 'perfshop:close') closeShop();
    if (data.type === 'perfshop:controllerMode') { setControllerEnabled(!!data.enabled); }
    if (data.type === 'perfshop:controllerInput') { controllerNav.handleInput(data.action); }
    if (data.type === 'perfshop:controllerAnalog') {
      controllerNav.handleAnalog(
        typeof data.lookX === 'number' ? data.lookX : 0,
        typeof data.lookY === 'number' ? data.lookY : 0
      );
    }
  });
})(window);