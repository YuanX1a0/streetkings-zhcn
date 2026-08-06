(function (window) {
  'use strict';

  var SK = window.StreetKings;

  var state = {
    vehicles: [],
    activeVehicleId: '',
    selectedVehicleId: '',
  };

  var els = {};

  function resolveEls() {
    els.list = document.getElementById('vehiclesList');
    els.panel = document.getElementById('vehiclesPanel');
  }

  function escapeHtml(str) {
    var el = document.createElement('span');
    el.appendChild(document.createTextNode(str == null ? '' : String(str)));
    return el.innerHTML;
  }

  function pad(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function formatTime(ms) {
    var totalSec = ms / 1000;
    var minutes = Math.floor(totalSec / 60);
    var seconds = Math.floor(totalSec % 60);
    var centiseconds = Math.floor((totalSec % 1) * 100);
    return minutes + ':' + pad(seconds) + '.' + pad(centiseconds);
  }

  function fmtCount(value) {
    return Math.floor(value || 0).toLocaleString('en-US');
  }

  function getVehicleById(vehicleId) {
    for (var i = 0; i < state.vehicles.length; i++) {
      if (state.vehicles[i].id === vehicleId) {
        return state.vehicles[i];
      }
    }
    return null;
  }

  function buildXpMeta(progression) {
    var levelStart = progression.currentLevelXp || 0;
    var nextLevelXp = progression.nextLevelXp;
    var currentXp = progression.xp || 0;
    var fill = 100;
    var text = '已满级';

    if (nextLevelXp != null) {
      var span = Math.max(1, nextLevelXp - levelStart);
      fill = Math.max(0, Math.min(100, ((currentXp - levelStart) / span) * 100));
      text = fmtCount(currentXp - levelStart) + ' / ' + fmtCount(span) + ' 经验';
    }

    return {
      fill: fill,
      text: text,
    };
  }

  function buildPartCards(parts) {
    if (!parts.categories.length) {
      return '<div class="phone-vehicles-empty phone-vehicles-empty--section">暂无改装件数据</div>';
    }

    var html = '<div class="phone-vehicles-mod-grid">';
    for (var i = 0; i < parts.categories.length; i++) {
      var item = parts.categories[i];
      var unlocked = item.unlockedOptions.length
        ? escapeHtml(item.unlockedOptions.join(', '))
        : '暂无';
      var nextUnlock = item.nextUnlock
        ? '下一解锁：Lv. ' + item.nextUnlock.level + ' ' + escapeHtml(item.nextUnlock.optionName)
        : '已全部解锁';

      html += '<div class="phone-vehicles-mod-card">'
        + '<div class="phone-vehicles-mod-top">'
        + '<span class="phone-vehicles-mod-name">' + escapeHtml(item.modName) + '</span>'
        + '<span class="phone-vehicles-mod-count">' + item.unlockedCount + ' / ' + item.totalCount + '</span>'
        + '</div>'
        + '<div class="phone-vehicles-mod-current">当前：' + escapeHtml(item.currentOptionName) + '</div>'
        + '<div class="phone-vehicles-mod-unlocked">已解锁：' + unlocked + '</div>'
        + '<div class="phone-vehicles-mod-next">' + nextUnlock + '</div>'
        + '</div>';
    }

    html += '</div>';
    return html;
  }

  function buildFutureUnlockCards(items) {
    if (!items.length) {
      return '<div class="phone-vehicles-empty phone-vehicles-empty--section">暂无其他待解锁</div>';
    }

    var html = '<div class="phone-vehicles-compact-grid">';
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      html += '<div class="phone-vehicles-future-row">'
        + '<span class="phone-vehicles-future-level">LV ' + item.level + '</span>'
        + '<div class="phone-vehicles-future-copy">'
        + '<span class="phone-vehicles-future-mod">' + escapeHtml(item.modName) + '</span>'
        + '<span class="phone-vehicles-future-option">' + escapeHtml(item.optionName) + '</span>'
        + '</div>'
        + '</div>';
    }

    html += '</div>';
    return html;
  }

  function buildEventRows(items) {
    if (!items.length) {
      return '<div class="phone-vehicles-empty phone-vehicles-empty--section">这辆车暂无赛事成绩记录</div>';
    }

    var html = '<div class="phone-vehicles-event-list">';
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var goal = '';
      if (item.goalTime != null) {
        goal = item.passed
          ? '<span class="phone-vehicles-event-goal is-pass">已达成目标</span>'
          : '<span class="phone-vehicles-event-goal">目标：' + formatTime(item.goalTime * 1000) + '</span>';
      }

      html += '<div class="phone-vehicles-event-row">'
        + '<div class="phone-vehicles-event-copy">'
        + '<span class="phone-vehicles-event-name">' + escapeHtml(item.name) + '</span>'
        + goal
        + '</div>'
        + '<span class="phone-vehicles-event-time">' + formatTime(item.score) + '</span>'
        + '</div>';
    }

    html += '</div>';
    return html;
  }

  function renderList() {
    if (!els.list) return;

    if (!state.vehicles.length) {
      els.list.innerHTML = '<div class="phone-vehicles-empty">暂无已拥有的车辆</div>';
      return;
    }

    var html = '';
    for (var i = 0; i < state.vehicles.length; i++) {
      var vehicle = state.vehicles[i];
      var classes = 'phone-vehicles-list-item';
      if (vehicle.id === state.selectedVehicleId) classes += ' is-selected';
      if (vehicle.id === state.activeVehicleId) classes += ' is-active';

      html += '<button type="button" class="' + classes + '" data-vehicle-id="' + escapeHtml(vehicle.id) + '">'
        + '<div class="phone-vehicles-list-top">'
        + '<span class="phone-vehicles-list-name">' + escapeHtml(vehicle.displayName) + '</span>'
        + '<span class="phone-vehicles-list-level">LV ' + ((vehicle.progression && vehicle.progression.level) || 1) + '</span>'
        + '</div>'
        + '<div class="phone-vehicles-list-meta">'
        + '<span class="phone-vehicles-list-model">' + escapeHtml(vehicle.modelName) + '</span>'
        + (vehicle.id === state.activeVehicleId ? '<span class="phone-vehicles-list-badge">使用中</span>' : '')
        + '</div>'
        + '</button>';
    }

    els.list.innerHTML = html;
  }

  function renderPanel() {
    if (!els.panel) return;

    var vehicle = getVehicleById(state.selectedVehicleId);
    if (!vehicle) {
      els.panel.innerHTML = '<div class="phone-vehicles-empty">选择一辆车辆</div>';
      return;
    }

    var progression = vehicle.progression || {};
    var xpMeta = buildXpMeta(progression);
    var totalFutureUnlocks = vehicle.futureVisualUnlocks.length + vehicle.futurePerformanceUnlocks.length;

    els.panel.innerHTML = ''
      + '<div class="phone-vehicles-hero">'
      + '<div class="phone-vehicles-hero-copy">'
      + '<span class="phone-vehicles-eyebrow">' + escapeHtml(vehicle.modelName) + '</span>'
      + '<h2 class="phone-vehicles-name">' + escapeHtml(vehicle.displayName) + '</h2>'
      + '<div class="phone-vehicles-tags">'
      + (vehicle.id === state.activeVehicleId ? '<span class="phone-vehicles-tag is-active">当前车辆</span>' : '<span class="phone-vehicles-tag">已拥有车辆</span>')
      + '<span class="phone-vehicles-tag">LV ' + (progression.level || 1) + '</span>'
      + '</div>'
      + '</div>'
      + '<div class="phone-vehicles-summary-grid">'
      + '<div class="phone-vehicles-summary-card">'
      + '<span class="phone-vehicles-summary-label">外观解锁</span>'
      + '<span class="phone-vehicles-summary-value">' + vehicle.visualParts.unlockedCount + ' / ' + vehicle.visualParts.totalCount + '</span>'
      + '</div>'
      + '<div class="phone-vehicles-summary-card">'
      + '<span class="phone-vehicles-summary-label">性能解锁</span>'
      + '<span class="phone-vehicles-summary-value">' + vehicle.performanceParts.unlockedCount + ' / ' + vehicle.performanceParts.totalCount + '</span>'
      + '</div>'
      + '<div class="phone-vehicles-summary-card">'
      + '<span class="phone-vehicles-summary-label">后续解锁</span>'
      + '<span class="phone-vehicles-summary-value">' + totalFutureUnlocks + '</span>'
      + '</div>'
      + '<div class="phone-vehicles-summary-card">'
      + '<span class="phone-vehicles-summary-label">赛事成绩</span>'
      + '<span class="phone-vehicles-summary-value">' + vehicle.eventResults.length + '</span>'
      + '</div>'
      + '</div>'
      + '</div>'
      + '<div class="phone-vehicles-section">'
      + '<div class="phone-vehicles-section-head">'
      + '<span class="phone-vehicles-section-title">成长进度</span>'
      + '<span class="phone-vehicles-section-stat">最高 ' + (progression.maxLevel || 1) + '</span>'
      + '</div>'
      + '<div class="phone-vehicles-progress-card">'
      + '<div class="phone-vehicles-progress-top">'
      + '<span class="phone-vehicles-progress-level">等级 ' + (progression.level || 1) + '</span>'
      + '<span class="phone-vehicles-progress-xp">' + escapeHtml(xpMeta.text) + '</span>'
      + '</div>'
      + '<div class="phone-vehicles-progress-bar"><span class="phone-vehicles-progress-fill" style="width:' + xpMeta.fill + '%"></span></div>'
      + '</div>'
      + '</div>'
      + '<div class="phone-vehicles-dashboard">'
      + '<div class="phone-vehicles-main-col">'
      + '<div class="phone-vehicles-section">'
      + '<div class="phone-vehicles-section-head">'
      + '<span class="phone-vehicles-section-title">外观配件</span>'
      + '<span class="phone-vehicles-section-stat">' + vehicle.visualParts.unlockedCount + ' / ' + vehicle.visualParts.totalCount + ' 已解锁</span>'
      + '</div>'
      + buildPartCards(vehicle.visualParts)
      + '</div>'
      + '<div class="phone-vehicles-section">'
      + '<div class="phone-vehicles-section-head">'
      + '<span class="phone-vehicles-section-title">性能配件</span>'
      + '<span class="phone-vehicles-section-stat">' + vehicle.performanceParts.unlockedCount + ' / ' + vehicle.performanceParts.totalCount + ' 已解锁</span>'
      + '</div>'
      + buildPartCards(vehicle.performanceParts)
      + '</div>'
      + '</div>'
      + '<div class="phone-vehicles-side-col">'
      + '<div class="phone-vehicles-section">'
      + '<div class="phone-vehicles-section-head">'
      + '<span class="phone-vehicles-section-title">下一等级解锁</span>'
      + '<span class="phone-vehicles-section-stat">' + totalFutureUnlocks + ' 项待解锁</span>'
      + '</div>'
      + '<div class="phone-vehicles-next-grid">'
      + '<div class="phone-vehicles-next-card">'
      + '<div class="phone-vehicles-section-head">'
      + '<span class="phone-vehicles-section-title">外观</span>'
      + '<span class="phone-vehicles-section-stat">' + vehicle.futureVisualUnlocks.length + '</span>'
      + '</div>'
      + buildFutureUnlockCards(vehicle.futureVisualUnlocks)
      + '</div>'
      + '<div class="phone-vehicles-next-card">'
      + '<div class="phone-vehicles-section-head">'
      + '<span class="phone-vehicles-section-title">性能</span>'
      + '<span class="phone-vehicles-section-stat">' + vehicle.futurePerformanceUnlocks.length + '</span>'
      + '</div>'
      + buildFutureUnlockCards(vehicle.futurePerformanceUnlocks)
      + '</div>'
      + '</div>'
      + '</div>'
      + '<div class="phone-vehicles-section">'
      + '<div class="phone-vehicles-section-head">'
      + '<span class="phone-vehicles-section-title">赛事成绩</span>'
      + '<span class="phone-vehicles-section-stat">' + vehicle.eventResults.length + ' 条记录</span>'
      + '</div>'
      + buildEventRows(vehicle.eventResults)
      + '</div>'
      + '</div>'
      + '</div>';
  }

  function selectVehicle(vehicleId) {
    state.selectedVehicleId = vehicleId;
    renderList();
    renderPanel();
  }

  function loadVehicles() {
    if (!els.list || !els.panel) return;

    els.list.innerHTML = '<div class="phone-vehicles-empty">加载中...</div>';
    els.panel.innerHTML = '<div class="phone-vehicles-empty">正在加载车辆总览...</div>';

    SK.nui.post('phone:vehicles:getData').done(function (data) {
      state.vehicles = data.vehicles || [];
      state.activeVehicleId = data.activeVehicleId || '';
      state.selectedVehicleId = state.activeVehicleId;

      if (!state.selectedVehicleId && state.vehicles.length) {
        state.selectedVehicleId = state.vehicles[0].id;
      }

      renderList();
      renderPanel();
    }).fail(function () {
      state.vehicles = [];
      state.activeVehicleId = '';
      state.selectedVehicleId = '';
      els.list.innerHTML = '<div class="phone-vehicles-empty">无法加载车辆</div>';
      els.panel.innerHTML = '<div class="phone-vehicles-empty">无法加载车辆总览</div>';
    });
  }

  $(function () {
    resolveEls();

    if (els.list) {
      els.list.addEventListener('click', function (event) {
        var button = event.target.closest('[data-vehicle-id]');
        if (!button) return;

        var vehicleId = button.getAttribute('data-vehicle-id');
        if (!vehicleId || vehicleId === state.selectedVehicleId) return;
        selectVehicle(vehicleId);
      });
    }
  });

  window.SKPhone.registerApp('Vehicles', function () {
    loadVehicles();
  });

  window.SKPhone.registerControllerAdapter('Vehicles', {
    onAnalogScroll: function (_, lookY) {
      if (!els.panel || Math.abs(lookY) < 0.01) {
        return false;
      }
      els.panel.scrollTop += lookY * 24;
      return true;
    }
  });
})(window);
