(function (window) {
  'use strict';

  var SK = window.StreetKings;

  function fmtCash(n) {
    return '$' + Math.floor(n).toLocaleString('en-US');
  }

  function fmtMiles(n) {
    return n < 10 ? n.toFixed(1) + ' mi' : Math.floor(n).toLocaleString('en-US') + ' mi';
  }

  function fmtSpeed(n) {
    return Math.floor(n).toLocaleString('en-US') + ' mph';
  }

  function fmtInt(n) {
    return Math.floor(n).toLocaleString('en-US');
  }

  function fmtXp(n) {
    return Math.floor(n).toLocaleString('en-US') + ' XP';
  }

  var STAT_CATEGORIES = [
    {
      name: '驾驶',
      icon: 'fa-road',
      stats: [
        { key: 'totalMilesDriven',   label: '累计里程',        fmt: fmtMiles, icon: 'fa-gauge-high' },
        { key: 'topSpeedMph',        label: '最高速度',            fmt: fmtSpeed, icon: 'fa-bolt' },
        { key: 'totalRepairs',       label: '维修次数',              fmt: fmtInt,   icon: 'fa-wrench' },
        { key: 'speedCameraFlashes', label: '测速拍照',    fmt: fmtInt,   icon: 'fa-camera' },
      ],
    },
    {
      name: '经济',
      icon: 'fa-coins',
      stats: [
        { key: 'totalCashEarned',    label: '累计收入',         fmt: fmtCash, icon: 'fa-arrow-trend-up' },
        { key: 'totalCashSpent',     label: '累计支出',          fmt: fmtCash, icon: 'fa-arrow-trend-down' },
        { key: 'clothingPurchased',  label: '购买服装',  fmt: fmtInt,  icon: 'fa-shirt' },
        { key: 'vehiclesOwned',      label: '拥有车辆',      fmt: fmtInt,  icon: 'fa-car' },
        { key: 'propertiesOwned',    label: '拥有房产',    fmt: fmtInt,  icon: 'fa-house' },
      ],
    },
    {
      name: '活动',
      icon: 'fa-trophy',
      stats: [
        { key: 'racesCompleted',      label: '完成比赛',     fmt: fmtInt, icon: 'fa-flag-checkered' },
        { key: 'racesWon',            label: '比赛胜场',           fmt: fmtInt, icon: 'fa-medal' },
        { key: 'npcChallengesWon',    label: 'NPC 挑战获胜',  fmt: fmtInt, icon: 'fa-users' },
        { key: 'rampagesCompleted',   label: '狂暴任务',            fmt: fmtInt, icon: 'fa-explosion' },
        { key: 'stuntJumpsCompleted', label: '特技跳台',         fmt: fmtInt, icon: 'fa-jet-fighter-up' },
      ],
    },
    {
      name: '警察',
      icon: 'fa-shield-halved',
      stats: [
        { key: 'policeBusts',   label: '被捕次数',  fmt: fmtInt, icon: 'fa-handcuffs' },
        { key: 'policeEscapes', label: '成功逃脱',        fmt: fmtInt, icon: 'fa-person-running' },
      ],
    },
  ];

  function buildStatsHtml(data) {
    var stats = data.stats || {};
    var pct = data.xpNeeded > 0 ? Math.min(100, Math.floor((data.xpInLevel / data.xpNeeded) * 100)) : 100;
    var isMax = data.level >= data.maxLevel;

    var html = '';

    html += '<div class="phone-stats-hero">';
    html +=   '<div class="phone-stats-cash">' + fmtCash(data.cash) + '</div>';
    html +=   '<div class="phone-stats-level-row">';
    html +=     '<span class="phone-stats-level-badge">LVL ' + data.level + '</span>';
    html +=     '<div class="phone-stats-xp-bar">';
    html +=       '<div class="phone-stats-xp-fill" style="width:' + pct + '%"></div>';
    html +=     '</div>';
    html +=     '<span class="phone-stats-xp-label">' + (isMax ? 'MAX' : pct + '%') + '</span>';
    html +=   '</div>';
    if (isMax) {
      html += '<div class="phone-stats-xp-meta">已达最高等级</div>';
    } else {
      var remain = data.xpRemainingToNext != null ? data.xpRemainingToNext : 0;
      var nextLv = data.nextLevel != null ? data.nextLevel : data.level + 1;
      html += '<div class="phone-stats-xp-meta">';
      html +=   '<span class="phone-stats-xp-meta-this">' + fmtXp(data.xpInLevel) + ' / ' + fmtXp(data.xpNeeded) + '</span>';
      html +=   '<span class="phone-stats-xp-meta-next">' + '还需 ' + fmtXp(remain) + ' 升至 ' + nextLv + ' 级' + '</span>';
      html += '</div>';
    }
    html += '</div>';

    stats.vehiclesOwned = data.vehiclesOwned || 0;
    stats.propertiesOwned = data.propertiesOwned || 0;

    html += '<div class="phone-stats-body">';
    for (var c = 0; c < STAT_CATEGORIES.length; c++) {
      var cat = STAT_CATEGORIES[c];
      html += '<div class="phone-stats-category">';
      html +=   '<div class="phone-stats-cat-header">';
      html +=     '<i class="fa-solid ' + cat.icon + '"></i>';
      html +=     '<span>' + cat.name + '</span>';
      html +=   '</div>';
      for (var s = 0; s < cat.stats.length; s++) {
        var def = cat.stats[s];
        var val = stats[def.key] != null ? stats[def.key] : 0;
        html += '<div class="phone-stats-row">';
        html +=   '<div class="phone-stats-row-left">';
        html +=     '<i class="fa-solid ' + def.icon + '"></i>';
        html +=     '<span>' + def.label + '</span>';
        html +=   '</div>';
        html +=   '<span class="phone-stats-row-value">' + def.fmt(val) + '</span>';
        html += '</div>';
      }
      html += '</div>';
    }
    html += '</div>';

    return html;
  }

  window.SKPhone.registerApp('Stats', function () {
    var container = document.getElementById('phoneAppStatsContent');
    if (container) container.innerHTML = '<div class="phone-stats-loading">加载中...</div>';

    SK.nui.post('phone:stats:getData').done(function (data) {
      window.SKPhone.setCashBalance(data.cash);
      if (container) container.innerHTML = buildStatsHtml(data);
    });
  });
})(window);
