(function (window, $) {
  'use strict';

  var SK = window.StreetKings || {};

  // -- Creator HUD panel ----------------------------------------------------
  var elPanel         = document.getElementById('skStuntdevPanel');
  var elCrosshair     = document.getElementById('skStuntdevCrosshair');
  var elTitle         = document.getElementById('skStuntdevTitle');
  var elSubtitle      = document.getElementById('skStuntdevSubtitle');
  var elModeName      = document.getElementById('skStuntdevModeName');
  var elModeDetail    = document.getElementById('skStuntdevModeDetail');
  var elPropsCard     = document.getElementById('skStuntdevPropsCard');
  var elChecklist     = document.getElementById('skStuntdevChecklist');
  var elControls      = document.getElementById('skStuntdevControls');

  var CHECKLIST_ITEMS = [
    { key: 'zoneA', label: '区域 A' },
    { key: 'zoneARamp', label: '斜坡 A' },
    { key: 'zoneB', label: '区域 B' },
    { key: 'zoneBRamp', label: '斜坡 B' }
  ];

  function propRow(label, value, accent) {
    return '<div class="sk-stuntdev-prop-row">'
      + '<span class="sk-stuntdev-prop-label">' + label + '</span>'
      + '<span class="sk-stuntdev-prop-value' + (accent ? ' is-accent' : '') + '">' + value + '</span>'
      + '</div>';
  }

  function ctrlGroup(title, lines) {
    return '<div class="sk-stuntdev-controls-group">'
      + '<div class="sk-stuntdev-controls-group-title">' + title + '</div>'
      + lines.join('\n')
      + '</div>';
  }

  function buildControlsHtml(d) {
    var placement = [];
    if (d.rampMode) {
      placement.push('<kbd>左键</kbd> 放置  <kbd>滚轮</kbd> 旋转');
      placement.push('<kbd>G</kbd> 切换模型  <kbd>1</kbd>/<kbd>2</kbd> 目标');
    } else {
      placement.push('<kbd>左键</kbd> 放置  <kbd>滚轮</kbd> 半径');
      placement.push('<kbd>R</kbd> 斜坡模式');
    }

    var tools = [];
    tools.push('<kbd>M</kbd> 标记点  <kbd>T</kbd> 试跳');
    tools.push('<kbd>R</kbd> ' + (d.rampMode ? '区域模式' : '斜坡模式'));

    var actions = [];
    actions.push('<kbd>Bksp</kbd> 撤销  <kbd>Del</kbd> 清除');
    actions.push('<kbd>F9</kbd> 导出  <kbd>Enter</kbd> 保存  <kbd>Esc</kbd> 退出');

    return ctrlGroup('放置', placement)
      + ctrlGroup('工具', tools)
      + ctrlGroup('操作', actions);
  }

  function renderPanel(d) {
    if (!elPanel) return;

    if (d.editingId) {
      elTitle.textContent = '正在编辑特技跳台';
      elSubtitle.textContent = d.editingName || d.editingId;
    } else {
      elTitle.textContent = '特技跳台编辑器';
      elSubtitle.textContent = '';
    }

    if (d.rampMode) {
      elModeName.textContent = '斜坡模式';
      elModeName.className = 'sk-stuntdev-mode-name is-active';
      elModeDetail.textContent = '目标：区域 ' + (d.rampTarget || 'A').toUpperCase();
    } else {
      elModeName.textContent = '区域模式';
      elModeName.className = 'sk-stuntdev-mode-name';
      var next = !d.hasZoneA ? 'A' : (!d.hasZoneB ? 'B' : '替换');
      elModeDetail.textContent = '下一个：' + next;
    }

    var propsHtml = '';
    if (d.rampMode) {
      propsHtml += propRow('模型', d.rampModel || '');
      propsHtml += propRow('朝向', d.heading != null ? d.heading.toFixed(1) + '\u00B0' : '0.0\u00B0');
    } else {
      propsHtml += propRow('半径', d.radius != null ? d.radius.toFixed(1) : '12.0');
    }
    propsHtml += propRow('标记点', d.hasSessionMark ? '已设置' : '\u2014');
    elPropsCard.innerHTML = propsHtml;

    var checkHtml = '';
    for (var i = 0; i < CHECKLIST_ITEMS.length; i++) {
      var ci = CHECKLIST_ITEMS[i];
      var placed = d.placed && d.placed[ci.key];
      checkHtml += '<div class="sk-stuntdev-check-row">'
        + '<span class="sk-stuntdev-check-dot' + (placed ? ' is-placed' : '') + '"></span>'
        + '<span class="sk-stuntdev-check-label' + (placed ? ' is-placed' : '') + '">' + ci.label + '</span>'
        + '</div>';
    }
    elChecklist.innerHTML = checkHtml;

    elControls.innerHTML = buildControlsHtml(d);

    elPanel.style.display = '';
    if (elCrosshair) elCrosshair.style.display = '';
  }

  function hidePanel() {
    if (elPanel) elPanel.style.display = 'none';
    if (elCrosshair) elCrosshair.style.display = 'none';
  }

  var elConfirm      = document.getElementById('skDevConfirm');
  var elConfirmEyebrow = document.getElementById('skDevConfirmEyebrow');
  var elConfirmTitle = document.getElementById('skDevConfirmTitle');
  var elConfirmBody  = document.getElementById('skDevConfirmBody');
  var elConfirmYes   = document.getElementById('skDevConfirmYes');
  var elConfirmNo    = document.getElementById('skDevConfirmNo');

  var elInput        = document.getElementById('skDevInput');
  var elInputEyebrow = document.getElementById('skDevInputEyebrow');
  var elInputTitle   = document.getElementById('skDevInputTitle');
  var elInputField   = document.getElementById('skDevInputField');
  var elInputError   = document.getElementById('skDevInputError');
  var elInputConfirm = document.getElementById('skDevInputConfirm');
  var elInputCancel  = document.getElementById('skDevInputCancel');

  function showEl(el) { el.style.display = ''; }
  function hideEl(el) { el.style.display = 'none'; }

  // Confirm dialog

  elConfirmYes.addEventListener('click', function () {
    SK.nui.post('stuntdev:confirmResult', { choice: 'yes' });
    hideEl(elConfirm);
  });

  elConfirmNo.addEventListener('click', function () {
    SK.nui.post('stuntdev:confirmResult', { choice: 'no' });
    hideEl(elConfirm);
  });

  // Input dialog

  function submitInput() {
    var val = elInputField.value.trim();
    if (!val) {
      elInputError.textContent = '请输入名称。';
      elInputField.focus();
      return;
    }
    elInputError.textContent = '';
    SK.nui.post('stuntdev:inputResult', { value: val });
    hideEl(elInput);
  }

  function cancelInput() {
    SK.nui.post('stuntdev:inputResult', { value: null });
    hideEl(elInput);
  }

  elInputConfirm.addEventListener('click', submitInput);
  elInputCancel.addEventListener('click', cancelInput);

  elInputField.addEventListener('keydown', function (e) {
    if (e.key === 'Enter')  { e.preventDefault(); submitInput(); }
    if (e.key === 'Escape') { e.preventDefault(); cancelInput(); }
  });

  // NUI message bridge

  window.addEventListener('message', function (e) {
    var d = e.data;

    if (d.type === 'stuntdev:update') {
      renderPanel(d);
      return;
    }

    if (d.type === 'stuntdev:hide') {
      hidePanel();
      return;
    }

    if (d.type === 'stuntdev:confirm') {
      if (d.show) {
        elConfirmEyebrow.textContent = d.eyebrow || '';
        elConfirmTitle.textContent   = d.title   || '';
        elConfirmBody.textContent    = d.body    || '';
        showEl(elConfirm);
      } else {
        hideEl(elConfirm);
      }
      return;
    }

    if (d.type === 'stuntdev:input') {
      if (d.show) {
        elInputEyebrow.textContent    = d.eyebrow     || '';
        elInputTitle.textContent      = d.title       || '';
        elInputField.placeholder      = d.placeholder || '输入名称...';
        elInputField.value            = d.defaultValue || '';
        elInputError.textContent      = '';
        showEl(elInput);
        setTimeout(function () { elInputField.focus(); }, 80);
      } else {
        hideEl(elInput);
      }
      return;
    }
  });

})(window, jQuery);
