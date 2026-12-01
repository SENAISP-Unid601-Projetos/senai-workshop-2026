/* ===== SENAI Workshop 2026 — Mural Ao Vivo (Geral e Por Turma/Curso) ===== */
(function () {
  "use strict";

  var S = window.SITE || {};
  var ROTATION_SECONDS = 10;
  var ROTATION_MS = ROTATION_SECONDS * 1000;

  var bodyEl = document.body;
  var lockedCourse = bodyEl ? String(bodyEl.getAttribute("data-course") || "").trim() : "";
  var isSubdir = !!lockedCourse || /\/html\//i.test(window.location.pathname || "");

  var I18N = {
    pt: {
      pageTitle: "SENAI Workshop 2026 — Mural Ao Vivo de Apresentações",
      pageTitleCourse: "SENAI Workshop 2026 — Mural Ao Vivo · {curso}",
      badgeLive: "MURAL AO VIVO",
      badgeSim: "MODO SIMULAÇÃO",
      badgeIdle: "AGUARDANDO HORÁRIO",
      heading: "Projetos em Apresentação Agora",
      headingCourse: "Mural · {curso}",
      theme: "Tema",
      back: "← Voltar ao Site",
      backCourse: "← Voltar para a Turma",
      pause: "Pausar",
      resume: "Retomar",
      simBtn: "Simular",
      simTitle: "🧪 Modo de Teste de Horário:",
      simHint: "Escolha um dia e horário para visualizar os projetos agendados naquele momento.",
      simDate: "Data",
      simTime: "Hora",
      simApply: "Aplicar",
      simReset: "Voltar ao Tempo Real",
      fullscreen: "Tela Cheia",
      exitFullscreen: "Sair da Tela Cheia",
      filterAll: "Todos",
      filterAllTurmas: "Todas as turmas",
      of: "de",
      presentingNow: "Em apresentação agora",
      scheduleTitle: "Agenda deste projeto",
      nowTag: "• Agora",
      membersLabel: "Integrantes da Equipe",
      visitSite: "Visitar site",
      techPitch: "Funcionamento",
      commercialPitch: "Comercial",
      coursePage: "Ver na turma",
      qrTitle: "QR Code do Projeto",
      qrDesc: "Aponte a câmera para abrir os detalhes e avaliar este grupo.",
      queueTitle: "Em apresentação neste horário",
      nextHint: "A seguir:",
      pausedHint: "Rotação pausada",
      emptyTitle: "Nenhuma apresentação neste horário",
      emptyDescInterval: "Estamos em intervalo ou fora da janela de apresentação dos grupos no horário consultado.",
      emptyDescCourseInterval: "Nenhum grupo de {curso} está agendado para apresentar exatamente neste dia e horário.",
      emptyUpcomingTitle: "Próximo bloco agendado",
      emptyNoUpcoming: "Não há apresentações futuras cadastradas na agenda após este horário.",
      openSimBtn: "🕒 Simular outro dia/horário",
      resetToLiveBtn: "⚡ Voltar ao horário atual",
      prevTitle: "Projeto anterior",
      nextTitle: "Próximo projeto",
      noDesc: "Projeto desenvolvido pelos alunos do SENAI São Carlos para o Workshop 2026."
    },
    en: {
      pageTitle: "SENAI Workshop 2026 — Live Presentation Board",
      pageTitleCourse: "SENAI Workshop 2026 — Live Board · {curso}",
      badgeLive: "LIVE BOARD",
      badgeSim: "SIMULATION MODE",
      badgeIdle: "OFF HOURS",
      heading: "Projects Presenting Right Now",
      headingCourse: "Live Board · {curso}",
      theme: "Theme",
      back: "← Back to Site",
      backCourse: "← Back to Class",
      pause: "Pause",
      resume: "Resume",
      simBtn: "Simulate",
      simTitle: "🧪 Schedule Test Mode:",
      simHint: "Pick a date and time to preview projects scheduled for that moment.",
      simDate: "Date",
      simTime: "Time",
      simApply: "Apply",
      simReset: "Back to Real Time",
      fullscreen: "Fullscreen",
      exitFullscreen: "Exit Fullscreen",
      filterAll: "All",
      filterAllTurmas: "All groups",
      of: "of",
      presentingNow: "Presenting right now",
      scheduleTitle: "Project schedule",
      nowTag: "• Now",
      membersLabel: "Team Members",
      visitSite: "Visit site",
      techPitch: "How it works",
      commercialPitch: "Commercial",
      coursePage: "View in class",
      qrTitle: "Project QR Code",
      qrDesc: "Scan with your phone to open details and rate this team.",
      queueTitle: "Currently presenting in this slot",
      nextHint: "Up next:",
      pausedHint: "Rotation paused",
      emptyTitle: "No presentations at this time",
      emptyDescInterval: "No teams are scheduled to present at the exact checked date and time.",
      emptyDescCourseInterval: "No {curso} teams are scheduled to present at this exact date and time.",
      emptyUpcomingTitle: "Next scheduled slot",
      emptyNoUpcoming: "There are no upcoming scheduled presentations after this time.",
      openSimBtn: "🕒 Simulate another date/time",
      resetToLiveBtn: "⚡ Back to current time",
      prevTitle: "Previous project",
      nextTitle: "Next project",
      noDesc: "Project developed by SENAI São Carlos students for Workshop 2026."
    }
  };

  function store(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      localStorage.setItem(k, v);
    } catch (e) {
      return null;
    }
  }

  var lang = store("lang") || "pt";
  var theme = store("theme") || "dark";

  function T(k) {
    return (I18N[lang] && I18N[lang][k]) || (I18N.pt && I18N.pt[k]) || k;
  }

  function tr(x) {
    return x && typeof x === "object" ? (x[lang] || x.pt || "") : (x || "");
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function safeUrl(u) {
    u = String(u || "").trim();
    if (!u) return "";
    if (/^(javascript|vbscript):/i.test(u)) return "";
    return u;
  }

  function resolveImg(u) {
    u = safeUrl(u);
    if (!u) return "";
    if (/^(https?:|\/\/|data:)/i.test(u)) return u;
    if (isSubdir) {
      if (u.indexOf("../") === 0) return u;
      if (u.indexOf("./") === 0) u = u.substring(2);
      if (u.indexOf("/") === 0) return u;
      return "../" + u;
    }
    if (u.indexOf("../") === 0) return u.replace(/^\.\.\//, "");
    return u;
  }

  function applyTheme() {
    document.documentElement.setAttribute("data-theme", theme);
  }
  applyTheme();

  function slugify(text) {
    return String(text || "")
      .toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");
  }

  function getProjectId(p, courseKey, index) {
    return String((p && p.id) || (p && slugify(p.nome)) || (courseKey + "-" + (index + 1)));
  }

  function getCustomBase() {
    return (store("custom_base_url") || S.baseUrl || "").trim().replace(/\/+$/, "");
  }

  function getProjectShareUrl(project, courseKey, index) {
    var pid = getProjectId(project, courseKey, index);
    var custom = getCustomBase();
    if (custom) {
      if (custom.indexOf(".html") !== -1) {
        return custom.split("#")[0].split("?")[0] + "#" + pid;
      }
      return custom + "/html/" + courseKey + ".html#" + pid;
    }
    var hrefClean = window.location.href.split("#")[0].split("?")[0];
    if (isSubdir) {
      var dirBase = hrefClean.replace(/\/[^\/]*$/, "");
      return dirBase + "/" + courseKey + ".html#" + pid;
    }
    var baseHref = hrefClean.replace(/mural\.html$/i, "").replace(/index\.html$/i, "").replace(/\/+$/, "");
    return baseHref + "/html/" + courseKey + ".html#" + pid;
  }

  function getCoursePageLink(courseKey, pid) {
    if (isSubdir) {
      return courseKey + ".html#" + pid;
    }
    return "html/" + courseKey + ".html#" + pid;
  }

  function formatTurma(turmaVal) {
    if (!turmaVal) return "";
    if (typeof turmaVal === "object") return tr(turmaVal) || "";
    return String(turmaVal).trim();
  }

  function getMembersList(p) {
    if (!p) return [];
    var list = p.integrantes || p.participantes;
    if (Array.isArray(list)) {
      return list.map(function (n) { return String(n).trim(); }).filter(Boolean);
    }
    if (typeof list === "string" && list.trim()) {
      return list.split(/[,;\n]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    }
    return [];
  }

  function formatScheduleList(p) {
    if (!p) return [];
    var rawList = p.apresentacao || p.apresentacoes || p.schedules || p.dias;
    if (Array.isArray(rawList) && rawList.length > 0) {
      var list = [];
      for (var i = 0; i < rawList.length; i++) {
        var item = rawList[i];
        if (!item) continue;
        if (typeof item === "string") {
          var str = String(tr(item) || "").trim();
          if (str) list.push({ data: "", horario: str });
        } else {
          var d = String(tr(item.data || item.dataApresentacao || item.dia || "") || "").trim();
          var h = String(tr(item.horario || item.horarioApresentacao || item.hora || "") || "").trim();
          if (d || h) list.push({ data: d, horario: h });
        }
      }
      if (list.length > 0) return list;
    }
    var singleD = String(tr(p.data || p.dataApresentacao) || "").trim();
    var singleH = String(tr(p.horario || p.horarioApresentacao || p.hora) || "").trim();
    if (singleD || singleH) return [{ data: singleD, horario: singleH }];
    return [];
  }

  /* ----- Parser de Data e Faixas de Horário ----- */
  function parseBRDate(dateStr) {
    var m = String(dateStr || "").trim().match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (!m) return null;
    return {
      day: parseInt(m[1], 10),
      month: parseInt(m[2], 10),
      year: parseInt(m[3], 10)
    };
  }

  function parseTimeRanges(horarioStr) {
    var ranges = [];
    var str = String(horarioStr || "");
    var regex = /(\d{1,2})\s*(?:[h:]\s*(\d{2})?|h)\s*(?:às|as|até|ate|-|–|—|a)\s*(\d{1,2})\s*(?:[h:]\s*(\d{2})?|h)/gi;
    var match;
    while ((match = regex.exec(str)) !== null) {
      var h1 = parseInt(match[1], 10);
      var m1 = match[2] ? parseInt(match[2], 10) : 0;
      var h2 = parseInt(match[3], 10);
      var m2 = match[4] ? parseInt(match[4], 10) : 0;
      if (!isNaN(h1) && !isNaN(h2)) {
        ranges.push({
          start: h1 * 60 + m1,
          end: h2 * 60 + m2
        });
      }
    }
    return ranges;
  }

  function isSameCalendarDay(dObj, dateInstance) {
    if (!dObj || !dateInstance) return false;
    return (
      dObj.day === dateInstance.getDate() &&
      dObj.month === (dateInstance.getMonth() + 1) &&
      dObj.year === dateInstance.getFullYear()
    );
  }

  function isScheduleSlotActiveAt(slot, dateInstance) {
    if (!slot || !slot.data) return false;
    var dObj = parseBRDate(slot.data);
    if (!isSameCalendarDay(dObj, dateInstance)) return false;

    var ranges = parseTimeRanges(slot.horario);
    if (!ranges.length) return true;

    var nowMinutes = dateInstance.getHours() * 60 + dateInstance.getMinutes();
    for (var i = 0; i < ranges.length; i++) {
      if (nowMinutes >= ranges[i].start && nowMinutes < ranges[i].end) {
        return true;
      }
    }
    return false;
  }

  function getCourseMeta(courseKey) {
    if (courseKey === "ds") return { sigla: "DS", css: "course-ds" };
    if (courseKey === "eletroeletronica" || courseKey === "ele") return { sigla: "ELE", css: "course-ele" };
    if (courseKey === "mecatronica" || courseKey === "mec") return { sigla: "MEC", css: "course-mec" };
    return { sigla: courseKey.toUpperCase().slice(0, 4), css: "course-ds" };
  }

  function interleaveByKey(items, keyFn) {
    if (!items || items.length <= 1) return items ? items.slice() : [];
    var buckets = {};
    var keys = [];
    items.forEach(function (item) {
      var k = keyFn(item) || "__outro__";
      if (!buckets[k]) {
        buckets[k] = [];
        keys.push(k);
      }
      buckets[k].push(item);
    });
    if (keys.length <= 1) return items.slice();

    var result = [];
    var maxLen = 0;
    keys.forEach(function (k) {
      if (buckets[k].length > maxLen) maxLen = buckets[k].length;
    });
    for (var round = 0; round < maxLen; round++) {
      for (var i = 0; i < keys.length; i++) {
        var el = buckets[keys[i]][round];
        if (el !== undefined) result.push(el);
      }
    }
    return result;
  }

  /* ----- Coleta & Intercalação de Projetos Ativos ----- */
  function collectAllActiveEntries(dateInstance) {
    var cursos = S.cursos || {};
    var courseKeys = (lockedCourse && cursos[lockedCourse]) ? [lockedCourse] : Object.keys(cursos);

    if (lockedCourse && cursos[lockedCourse]) {
      var c = cursos[lockedCourse];
      var list = [];
      (c.projetos || []).forEach(function (p, idx) {
        var sched = formatScheduleList(p);
        var activeSlot = null;
        for (var i = 0; i < sched.length; i++) {
          if (isScheduleSlotActiveAt(sched[i], dateInstance)) {
            activeSlot = sched[i];
            break;
          }
        }
        if (activeSlot) {
          list.push({
            project: p,
            courseKey: lockedCourse,
            course: c,
            courseMeta: getCourseMeta(lockedCourse),
            turmaText: formatTurma(p.turma),
            originalIndex: idx,
            id: getProjectId(p, lockedCourse, idx),
            schedule: sched,
            activeSlot: activeSlot
          });
        }
      });
      // Intercala sub-turmas daquele curso (ex: 2IDS-SEDUC e 2IDS-SC)
      return interleaveByKey(list, function (e) { return e.turmaText; });
    }

    var byCourse = {};
    courseKeys.forEach(function (courseKey) {
      var c = cursos[courseKey];
      if (!c || !Array.isArray(c.projetos)) return;
      c.projetos.forEach(function (p, idx) {
        var sched = formatScheduleList(p);
        var activeSlot = null;
        for (var i = 0; i < sched.length; i++) {
          if (isScheduleSlotActiveAt(sched[i], dateInstance)) {
            activeSlot = sched[i];
            break;
          }
        }
        if (activeSlot) {
          if (!byCourse[courseKey]) byCourse[courseKey] = [];
          byCourse[courseKey].push({
            project: p,
            courseKey: courseKey,
            course: c,
            courseMeta: getCourseMeta(courseKey),
            turmaText: formatTurma(p.turma),
            originalIndex: idx,
            id: getProjectId(p, courseKey, idx),
            schedule: sched,
            activeSlot: activeSlot
          });
        }
      });
    });

    // Intercala entre os cursos (round-robin) para variedade justa no telão
    var interleaved = [];
    var activeCourseKeys = courseKeys.filter(function (k) { return byCourse[k] && byCourse[k].length > 0; });
    var maxLen = 0;
    activeCourseKeys.forEach(function (k) {
      if (byCourse[k].length > maxLen) maxLen = byCourse[k].length;
    });
    for (var round = 0; round < maxLen; round++) {
      for (var cIdx = 0; cIdx < activeCourseKeys.length; cIdx++) {
        var item = byCourse[activeCourseKeys[cIdx]][round];
        if (item) interleaved.push(item);
      }
    }

    return interleaved;
  }

  /* Busca o próximo horário/dia agendado quando não há nada agora */
  function findNextScheduledBlock(dateInstance) {
    var cursos = S.cursos || {};
    var courseKeys = (lockedCourse && cursos[lockedCourse]) ? [lockedCourse] : Object.keys(cursos);
    var nowMs = dateInstance.getTime();
    var bestStartMs = Infinity;
    var bestInfo = null;
    var entriesByStart = {};

    courseKeys.forEach(function (courseKey) {
      var c = cursos[courseKey];
      if (!c || !Array.isArray(c.projetos)) return;
      c.projetos.forEach(function (p) {
        var sched = formatScheduleList(p);
        sched.forEach(function (slot) {
          var dObj = parseBRDate(slot.data);
          if (!dObj) return;
          var ranges = parseTimeRanges(slot.horario);
          ranges.forEach(function (r) {
            var startDt = new Date(dObj.year, dObj.month - 1, dObj.day, Math.floor(r.start / 60), r.start % 60, 0, 0);
            var startMs = startDt.getTime();
            if (startMs > nowMs) {
              var key = String(startMs);
              if (!entriesByStart[key]) {
                entriesByStart[key] = {
                  startDt: startDt,
                  dataStr: slot.data,
                  startHourStr: String(Math.floor(r.start / 60)).padStart(2, "0") + "h" + (r.start % 60 ? String(r.start % 60).padStart(2, "0") : "00"),
                  endHourStr: String(Math.floor(r.end / 60)).padStart(2, "0") + "h" + (r.end % 60 ? String(r.end % 60).padStart(2, "0") : "00"),
                  projects: []
                };
              }
              entriesByStart[key].projects.push({
                nome: p.nome,
                turma: formatTurma(p.turma),
                curso: tr(c.nome)
              });
              if (startMs < bestStartMs) {
                bestStartMs = startMs;
                bestInfo = entriesByStart[key];
              }
            }
          });
        });
      });
    });

    return bestInfo;
  }

  /* ----- Estado do Mural ----- */
  var allActiveEntries = [];
  var filteredEntries = [];
  var selectedCourse = lockedCourse || "all";
  var selectedTurma = "all";
  var currentIndex = 0;
  var isPaused = false;
  var simulatedDate = null;
  var elapsedMs = 0;
  var lastTickTime = Date.now();
  var lastMinuteKey = "";
  var lastEntriesSignature = "";

  /* Lê parâmetros iniciais opcionais da URL (?curso=ds&turma=2IDS-SC&data=2026-12-02&hora=14:00) */
  function readUrlParams() {
    try {
      var params = new URLSearchParams(window.location.search);
      if (!lockedCourse) {
        var cursoParam = params.get("curso");
        if (cursoParam && S.cursos && S.cursos[cursoParam]) {
          selectedCourse = cursoParam;
        }
      }
      var turmaParam = params.get("turma");
      if (turmaParam) {
        selectedTurma = turmaParam;
      }
      var dataParam = params.get("data");
      var horaParam = params.get("hora");
      if (dataParam) {
        var parsedSim = buildDateFromInputs(dataParam, horaParam || "09:30");
        if (parsedSim) {
          simulatedDate = parsedSim;
        }
      }
    } catch (e) { }
  }

  function buildDateFromInputs(dateVal, timeVal) {
    if (!dateVal) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateVal)) {
      var dParts = dateVal.split("-");
      var yr = parseInt(dParts[0], 10);
      var mo = parseInt(dParts[1], 10);
      var dy = parseInt(dParts[2], 10);
      var tParts = String(timeVal || "09:30").split(":");
      var hr = parseInt(tParts[0], 10) || 0;
      var mn = parseInt(tParts[1], 10) || 0;
      return new Date(yr, mo - 1, dy, hr, mn, 0, 0);
    }
    return null;
  }

  function getEffectiveNow() {
    if (simulatedDate) return new Date(simulatedDate.getTime());
    return new Date();
  }

  function getLockedCourseName() {
    if (!lockedCourse || !S.cursos || !S.cursos[lockedCourse]) return "";
    return tr(S.cursos[lockedCourse].nome);
  }

  function updateClockDisplay(now) {
    var timeEl = document.getElementById("muralClockTime");
    var dateEl = document.getElementById("muralClockDate");
    var locale = lang === "pt" ? "pt-BR" : "en-US";

    if (timeEl) {
      timeEl.textContent = now.toLocaleTimeString(locale, {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
      });
    }
    if (dateEl) {
      dateEl.textContent = now.toLocaleDateString(locale, {
        weekday: "short",
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
      });
    }
  }

  function updateHeaderTexts() {
    var courseName = getLockedCourseName();
    document.title = courseName
      ? T("pageTitleCourse").replace("{curso}", courseName)
      : T("pageTitle");
    document.documentElement.lang = lang === "pt" ? "pt-BR" : "en";

    var headingEl = document.getElementById("muralHeading");
    if (headingEl) {
      headingEl.textContent = courseName
        ? T("headingCourse").replace("{curso}", courseName)
        : T("heading");
    }

    var badgeEl = document.getElementById("muralLiveBadge");
    var badgeTextEl = document.getElementById("muralBadgeText");
    if (badgeEl && badgeTextEl) {
      badgeEl.classList.remove("is-sim", "is-idle");
      if (simulatedDate) {
        badgeEl.classList.add("is-sim");
        badgeTextEl.textContent = T("badgeSim");
      } else if (filteredEntries.length === 0) {
        badgeEl.classList.add("is-idle");
        badgeTextEl.textContent = T("badgeIdle");
      } else {
        badgeTextEl.textContent = T("badgeLive");
      }
    }

    var themeBtn = document.getElementById("muralThemeBtn");
    if (themeBtn) themeBtn.textContent = T("theme") + " " + (theme === "dark" ? "☀" : "☾");

    var backBtn = document.getElementById("muralBackBtn");
    if (backBtn) {
      if (lockedCourse) {
        backBtn.setAttribute("href", lockedCourse + ".html");
        backBtn.textContent = T("backCourse");
      } else {
        backBtn.setAttribute("href", isSubdir ? "../index.html" : "index.html");
        backBtn.textContent = T("back");
      }
    }

    var playBtn = document.getElementById("muralPlayPauseBtn");
    var playIcon = document.getElementById("muralPlayIcon");
    var playLabel = document.getElementById("muralPlayLabel");
    if (playBtn && playIcon && playLabel) {
      playBtn.classList.toggle("is-paused", isPaused);
      playIcon.textContent = isPaused ? "▶" : "⏸";
      playLabel.textContent = isPaused ? T("resume") : T("pause");
    }

    var simBtn = document.getElementById("muralSimToggleBtn");
    var simLabel = document.getElementById("muralSimBtnLabel");
    if (simBtn && simLabel) {
      simBtn.classList.toggle("is-active", !!simulatedDate);
      simLabel.textContent = T("simBtn");
    }

    var fsLabel = document.getElementById("muralFsLabel");
    if (fsLabel) {
      var isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
      fsLabel.textContent = isFs ? T("exitFullscreen") : T("fullscreen");
    }

    var prevBtn = document.getElementById("muralPrevBtn");
    var nextBtn = document.getElementById("muralNextBtn");
    if (prevBtn) prevBtn.title = T("prevTitle");
    if (nextBtn) nextBtn.title = T("nextTitle");

    var badgePt = document.getElementById("mural-lang-pt");
    var badgeEn = document.getElementById("mural-lang-en");
    if (badgePt) badgePt.classList.toggle("active", lang === "pt");
    if (badgeEn) badgeEn.classList.toggle("active", lang === "en");

    var simTitle = document.getElementById("muralSimBarTitle");
    var simHint = document.getElementById("muralSimBarHint");
    var simDateLabel = document.getElementById("muralSimDateLabel");
    var simTimeLabel = document.getElementById("muralSimTimeLabel");
    var simApply = document.getElementById("muralSimApplyBtn");
    var simReset = document.getElementById("muralSimResetBtn");
    if (simTitle) simTitle.textContent = T("simTitle");
    if (simHint) simHint.textContent = T("simHint");
    if (simDateLabel) simDateLabel.textContent = T("simDate");
    if (simTimeLabel) simTimeLabel.textContent = T("simTime");
    if (simApply) simApply.textContent = T("simApply");
    if (simReset) simReset.textContent = T("simReset");
  }

  function renderFilters() {
    var container = document.getElementById("muralCourseFilters");
    if (!container) return;

    if (lockedCourse) {
      // No mural da turma/curso, filtra pelas sub-turmas ativas (ex: 2IDS-SEDUC, 2IDS-SC)
      var turmaCounts = {};
      var turmaList = [];
      allActiveEntries.forEach(function (entry) {
        var tName = entry.turmaText || "";
        if (!tName) return;
        if (!turmaCounts[tName]) {
          turmaCounts[tName] = 0;
          turmaList.push(tName);
        }
        turmaCounts[tName]++;
      });

      if (selectedTurma !== "all" && !turmaCounts[selectedTurma]) {
        selectedTurma = "all";
      }

      var htmlTurma = '<button type="button" class="mural-filter-chip' + (selectedTurma === "all" ? " active" : "") + '" data-turma="all">' +
        '<span>' + esc(T("filterAllTurmas")) + '</span>' +
        '<span class="mural-filter-count">' + allActiveEntries.length + '</span>' +
        '</button>';

      turmaList.forEach(function (tName) {
        htmlTurma += '<button type="button" class="mural-filter-chip' + (selectedTurma === tName ? " active" : "") + '" data-turma="' + esc(tName) + '">' +
          '<span>' + esc(tName) + '</span>' +
          '<span class="mural-filter-count">' + turmaCounts[tName] + '</span>' +
          '</button>';
      });

      container.innerHTML = htmlTurma;

      var tBtns = container.querySelectorAll(".mural-filter-chip");
      tBtns.forEach(function (btn) {
        btn.onclick = function () {
          selectedTurma = btn.getAttribute("data-turma") || "all";
          applyFilterAndRender(true);
        };
      });
      return;
    }

    var counts = { all: allActiveEntries.length };
    Object.keys(S.cursos || {}).forEach(function (k) { counts[k] = 0; });
    allActiveEntries.forEach(function (entry) {
      counts[entry.courseKey] = (counts[entry.courseKey] || 0) + 1;
    });

    if (selectedCourse !== "all" && !counts[selectedCourse]) {
      selectedCourse = "all";
    }

    var html = '<button type="button" class="mural-filter-chip' + (selectedCourse === "all" ? " active" : "") + '" data-course="all">' +
      '<span>' + esc(T("filterAll")) + '</span>' +
      '<span class="mural-filter-count">' + counts.all + '</span>' +
      '</button>';

    Object.keys(S.cursos || {}).forEach(function (k) {
      if (!counts[k]) return;
      var c = S.cursos[k];
      html += '<button type="button" class="mural-filter-chip' + (selectedCourse === k ? " active" : "") + '" data-course="' + esc(k) + '">' +
        '<span>' + esc(tr(c.nome)) + '</span>' +
        '<span class="mural-filter-count">' + counts[k] + '</span>' +
        '</button>';
    });

    container.innerHTML = html;

    var btns = container.querySelectorAll(".mural-filter-chip");
    btns.forEach(function (btn) {
      btn.onclick = function () {
        selectedCourse = btn.getAttribute("data-course") || "all";
        applyFilterAndRender(true);
      };
    });
  }

  function renderStage() {
    var stage = document.getElementById("muralStage");
    var queueSection = document.getElementById("muralQueueSection");
    var counterEl = document.getElementById("muralCounter");
    var countdownEl = document.getElementById("muralCountdownPill");
    if (!stage) return;

    if (!filteredEntries.length) {
      if (queueSection) queueSection.style.display = "none";
      if (counterEl) counterEl.textContent = "0 " + T("of") + " 0";
      if (countdownEl) countdownEl.textContent = "—";
      updateProgressUI(0);

      var now = getEffectiveNow();
      var upcoming = findNextScheduledBlock(now);
      var upcomingHtml = "";
      if (upcoming) {
        var pills = upcoming.projects.slice(0, 12).map(function (pr) {
          return '<span class="mural-upcoming-pill">' + esc(pr.nome) + (pr.turma ? ' · ' + esc(pr.turma) : '') + '</span>';
        }).join("");
        var extra = upcoming.projects.length > 12 ? '<span class="mural-upcoming-pill">+' + (upcoming.projects.length - 12) + '</span>' : '';
        upcomingHtml = '<div class="mural-upcoming-box">' +
          '<div class="mural-upcoming-header">' +
          '<strong>📅 ' + esc(T("emptyUpcomingTitle")) + ': ' + esc(upcoming.dataStr) + '</strong>' +
          '<span>⏰ ' + esc(upcoming.startHourStr) + ' – ' + esc(upcoming.endHourStr) + ' (' + upcoming.projects.length + ')</span>' +
          '</div>' +
          '<div class="mural-upcoming-pills">' + pills + extra + '</div>' +
          '</div>';
      } else {
        upcomingHtml = '<p class="mural-empty-desc">' + esc(T("emptyNoUpcoming")) + '</p>';
      }

      var courseName = getLockedCourseName();
      var emptyDesc = courseName
        ? T("emptyDescCourseInterval").replace("{curso}", courseName)
        : T("emptyDescInterval");

      stage.innerHTML = '<article class="mural-empty-card">' +
        '<div class="mural-empty-icon">🕒</div>' +
        '<h2>' + esc(T("emptyTitle")) + '</h2>' +
        '<p class="mural-empty-desc">' + esc(emptyDesc) + '</p>' +
        upcomingHtml +
        '<div class="mural-empty-actions">' +
        '<button type="button" class="btn-ghost" id="muralEmptySimBtn">' + esc(T("openSimBtn")) + '</button>' +
        (simulatedDate ? '<button type="button" class="btn-ghost" id="muralEmptyResetBtn">' + esc(T("resetToLiveBtn")) + '</button>' : '') +
        '</div>' +
        '</article>';

      var emptySimBtn = document.getElementById("muralEmptySimBtn");
      if (emptySimBtn) {
        emptySimBtn.onclick = function () {
          var bar = document.getElementById("muralSimBar");
          if (bar) bar.style.display = "block";
        };
      }
      var emptyResetBtn = document.getElementById("muralEmptyResetBtn");
      if (emptyResetBtn) {
        emptyResetBtn.onclick = resetSimulation;
      }
      return;
    }

    if (currentIndex >= filteredEntries.length) currentIndex = 0;
    if (currentIndex < 0) currentIndex = filteredEntries.length - 1;

    var entry = filteredEntries[currentIndex];
    var p = entry.project;
    var c = entry.course;
    var now = getEffectiveNow();
    var img = resolveImg(p.imagem || c.imagem);
    var turmaText = entry.turmaText;
    var members = getMembersList(p);
    var shareUrl = getProjectShareUrl(p, entry.courseKey, entry.originalIndex);

    var qrSvg = "";
    if (window.QRCode && typeof window.QRCode.generateSVG === "function") {
      qrSvg = window.QRCode.generateSVG(shareUrl, { size: 180, margin: 1 });
    }

    var schedHtml = entry.schedule.map(function (slot) {
      var activeNow = isScheduleSlotActiveAt(slot, now);
      return '<div class="mural-schedule-item' + (activeNow ? ' is-now' : '') + '">' +
        '<span>📅 ' + esc(slot.data) + (slot.horario ? ' • ⏰ ' + esc(slot.horario) : '') + '</span>' +
        (activeNow ? '<span class="mural-schedule-now-tag">' + esc(T("nowTag")) + '</span>' : '') +
        '</div>';
    }).join("");

    var membersHtml = members.map(function (m) {
      return '<span class="mural-member-chip">' + esc(m) + '</span>';
    }).join("");

    var actionLinks = "";
    if (safeUrl(p.landing)) {
      actionLinks += '<a class="mural-action-link primary" href="' + esc(safeUrl(p.landing)) + '" target="_blank" rel="noopener">🌐 ' + esc(T("visitSite")) + ' ↗</a>';
    }
    if (safeUrl(p.funcionamento)) {
      actionLinks += '<a class="mural-action-link" href="' + esc(safeUrl(p.funcionamento)) + '" target="_blank" rel="noopener">⚙️ ' + esc(T("techPitch")) + ' ↗</a>';
    }
    if (safeUrl(p.comercial)) {
      actionLinks += '<a class="mural-action-link" href="' + esc(safeUrl(p.comercial)) + '" target="_blank" rel="noopener">🎬 ' + esc(T("commercialPitch")) + ' ↗</a>';
    }
    actionLinks += '<a class="mural-action-link" href="' + esc(getCoursePageLink(entry.courseKey, entry.id)) + '">🔎 ' + esc(T("coursePage")) + '</a>';

    var initials = String(p.nome || "S").trim().slice(0, 2).toUpperCase();

    stage.innerHTML =
      '<article class="mural-spotlight">' +
      '<div class="mural-media-col">' +
      '<div class="mural-cover-box" id="muralCoverBox">' +
      (img
        ? '<img src="' + esc(img) + '" alt="' + esc(p.nome) + '" id="muralSpotlightImg">'
        : '<div class="mural-cover-fallback">' + esc(initials) + '</div>') +
      '<div class="mural-cover-overlay-top">' +
      '<span class="mural-course-pill ' + esc(entry.courseMeta.css) + '">' + esc(tr(c.nome)) + '</span>' +
      (turmaText ? '<span class="mural-turma-pill">' + esc(turmaText) + '</span>' : '') +
      '</div>' +
      '</div>' +
      '<div class="mural-schedule-box">' +
      '<span class="mural-schedule-title">' + esc(T("scheduleTitle")) + '</span>' +
      schedHtml +
      '</div>' +
      '</div>' +
      '<div class="mural-info-col">' +
      '<div class="mural-info-top">' +
      '<div class="mural-status-line">' +
      '<span class="mural-presenting-tag"><span class="mural-pulse-dot" aria-hidden="true"></span> ' + esc(T("presentingNow")) + '</span>' +
      '<span class="mural-counter">' + (currentIndex + 1) + ' ' + esc(T("of")) + ' ' + filteredEntries.length + '</span>' +
      '</div>' +
      '<h2 class="mural-project-title">' + esc(p.nome) + '</h2>' +
      (p.subtitulo ? '<p class="mural-project-sub">' + esc(p.subtitulo) + '</p>' : '') +
      '<p class="mural-project-desc">' + esc(p.descricao || T("noDesc")) + '</p>' +
      (membersHtml
        ? '<div class="mural-members-box"><span class="mural-members-label">' + esc(T("membersLabel")) + '</span><div class="mural-members-list">' + membersHtml + '</div></div>'
        : '') +
      '</div>' +
      '<div class="mural-info-bottom">' +
      '<div class="mural-project-links">' + actionLinks + '</div>' +
      (qrSvg
        ? '<div class="mural-qr-card"><div class="mural-qr-frame">' + qrSvg + '</div><div class="mural-qr-caption"><strong>' + esc(T("qrTitle")) + '</strong><span>' + esc(T("qrDesc")) + '</span></div></div>'
        : '') +
      '</div>' +
      '</div>' +
      '</article>';

    var spotImg = document.getElementById("muralSpotlightImg");
    if (spotImg) {
      spotImg.onerror = function () {
        var box = document.getElementById("muralCoverBox");
        if (box && spotImg.parentNode === box) {
          spotImg.remove();
          var fb = document.createElement("div");
          fb.className = "mural-cover-fallback";
          fb.textContent = initials;
          box.insertBefore(fb, box.firstChild);
        }
      };
    }

    if (counterEl) counterEl.textContent = (currentIndex + 1) + " " + T("of") + " " + filteredEntries.length;
    renderQueue();
  }

  function renderQueue() {
    var queueSection = document.getElementById("muralQueueSection");
    var queueTitle = document.getElementById("muralQueueTitle");
    var nextHint = document.getElementById("muralNextHint");
    var track = document.getElementById("muralQueueTrack");
    if (!queueSection || !track) return;

    queueSection.style.display = "flex";
    if (queueTitle) queueTitle.textContent = T("queueTitle") + " (" + filteredEntries.length + ")";

    if (nextHint) {
      if (isPaused) {
        nextHint.textContent = T("pausedHint");
      } else if (filteredEntries.length > 1) {
        var nextIdx = (currentIndex + 1) % filteredEntries.length;
        nextHint.innerHTML = esc(T("nextHint")) + " <strong>" + esc(filteredEntries[nextIdx].project.nome) + "</strong>";
      } else {
        nextHint.textContent = "";
      }
    }

    track.innerHTML = filteredEntries.map(function (entry, idx) {
      var p = entry.project;
      var img = resolveImg(p.imagem || entry.course.imagem);
      var initials = String(p.nome || "S").trim().slice(0, 2).toUpperCase();
      return '<button type="button" class="mural-queue-item' + (idx === currentIndex ? ' active' : '') + '" data-qidx="' + idx + '">' +
        '<div class="mural-queue-thumb">' +
        (img ? '<img src="' + esc(img) + '" alt="" loading="lazy" onerror="this.remove()">' : esc(initials)) +
        '</div>' +
        '<div class="mural-queue-meta">' +
        '<strong>' + esc(p.nome) + '</strong>' +
        '<span>' + esc(entry.courseMeta.sigla) + (entry.turmaText ? ' · ' + esc(entry.turmaText) : '') + '</span>' +
        '</div>' +
        '</button>';
    }).join("");

    var items = track.querySelectorAll(".mural-queue-item");
    items.forEach(function (btn) {
      btn.onclick = function () {
        var targetIdx = parseInt(btn.getAttribute("data-qidx"), 10);
        if (!isNaN(targetIdx)) {
          currentIndex = targetIdx;
          elapsedMs = 0;
          renderStage();
        }
      };
    });

    var activeItem = track.querySelector(".mural-queue-item.active");
    if (activeItem && typeof activeItem.scrollIntoView === "function") {
      activeItem.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }
  }

  function updateProgressUI(progressRatio) {
    var fill = document.getElementById("muralProgressFill");
    var pill = document.getElementById("muralCountdownPill");
    if (fill) {
      fill.style.width = Math.min(100, Math.max(0, progressRatio * 100)).toFixed(1) + "%";
    }
    if (pill && filteredEntries.length > 0) {
      var remaining = Math.max(1, Math.ceil((ROTATION_MS - elapsedMs) / 1000));
      pill.textContent = isPaused ? "⏸" : remaining + "s";
    }
  }

  function applyFilterAndRender(resetIndex) {
    if (lockedCourse) {
      if (selectedTurma === "all") {
        filteredEntries = allActiveEntries.slice();
      } else {
        filteredEntries = allActiveEntries.filter(function (e) { return e.turmaText === selectedTurma; });
      }
    } else if (selectedCourse === "all") {
      filteredEntries = allActiveEntries.slice();
    } else {
      filteredEntries = allActiveEntries.filter(function (e) { return e.courseKey === selectedCourse; });
    }

    if (resetIndex) {
      currentIndex = 0;
      elapsedMs = 0;
    } else if (currentIndex >= filteredEntries.length) {
      currentIndex = 0;
    }

    updateHeaderTexts();
    renderFilters();
    renderStage();
  }

  function refreshActiveProjects(forceRender) {
    var now = getEffectiveNow();
    updateClockDisplay(now);

    var minKey = now.getFullYear() + "-" + now.getMonth() + "-" + now.getDate() + " " + now.getHours() + ":" + now.getMinutes();
    if (!forceRender && minKey === lastMinuteKey) {
      return;
    }
    lastMinuteKey = minKey;

    var nextActive = collectAllActiveEntries(now);
    var nextSig = nextActive.map(function (e) { return e.id; }).join("|");

    if (forceRender || nextSig !== lastEntriesSignature) {
      allActiveEntries = nextActive;
      lastEntriesSignature = nextSig;
      applyFilterAndRender(false);
    }
  }

  function nextProject() {
    if (filteredEntries.length <= 1) {
      elapsedMs = 0;
      return;
    }
    currentIndex = (currentIndex + 1) % filteredEntries.length;
    elapsedMs = 0;
    renderStage();
  }

  function prevProject() {
    if (filteredEntries.length <= 1) {
      elapsedMs = 0;
      return;
    }
    currentIndex = (currentIndex - 1 + filteredEntries.length) % filteredEntries.length;
    elapsedMs = 0;
    renderStage();
  }

  function resetSimulation() {
    simulatedDate = null;
    elapsedMs = 0;
    lastMinuteKey = "";
    refreshActiveProjects(true);
  }

  /* ----- Loop principal de 10 segundos e relógio ----- */
  function startLoop() {
    lastTickTime = Date.now();
    setInterval(function () {
      var nowTick = Date.now();
      var delta = nowTick - lastTickTime;
      lastTickTime = nowTick;

      refreshActiveProjects(false);

      if (filteredEntries.length > 0) {
        if (!isPaused) {
          elapsedMs += delta;
          if (elapsedMs >= ROTATION_MS) {
            nextProject();
          }
        }
        updateProgressUI(elapsedMs / ROTATION_MS);
      }
    }, 100);
  }

  /* ----- Eventos de Interface ----- */
  function bindEvents() {
    var prevBtn = document.getElementById("muralPrevBtn");
    var nextBtn = document.getElementById("muralNextBtn");
    var playBtn = document.getElementById("muralPlayPauseBtn");
    var themeBtn = document.getElementById("muralThemeBtn");
    var langBtn = document.getElementById("muralLangBtn");
    var fsBtn = document.getElementById("muralFullscreenBtn");
    var simToggle = document.getElementById("muralSimToggleBtn");
    var simBar = document.getElementById("muralSimBar");
    var simApply = document.getElementById("muralSimApplyBtn");
    var simReset = document.getElementById("muralSimResetBtn");

    if (prevBtn) prevBtn.onclick = prevProject;
    if (nextBtn) nextBtn.onclick = nextProject;

    if (playBtn) {
      playBtn.onclick = function () {
        isPaused = !isPaused;
        updateHeaderTexts();
        renderQueue();
      };
    }

    if (themeBtn) {
      themeBtn.onclick = function () {
        theme = theme === "dark" ? "light" : "dark";
        store("theme", theme);
        applyTheme();
        updateHeaderTexts();
      };
    }

    if (langBtn) {
      langBtn.onclick = function (e) {
        var bPt = document.getElementById("mural-lang-pt");
        var bEn = document.getElementById("mural-lang-en");
        if (e && e.target === bPt) {
          if (lang === "pt") return;
          lang = "pt";
        } else if (e && e.target === bEn) {
          if (lang === "en") return;
          lang = "en";
        } else {
          lang = lang === "pt" ? "en" : "pt";
        }
        store("lang", lang);
        updateClockDisplay(getEffectiveNow());
        applyFilterAndRender(false);
      };
    }

    if (fsBtn) {
      fsBtn.onclick = function () {
        var docEl = document.documentElement;
        if (!document.fullscreenElement && !document.webkitFullscreenElement) {
          if (docEl.requestFullscreen) docEl.requestFullscreen();
          else if (docEl.webkitRequestFullscreen) docEl.webkitRequestFullscreen();
        } else {
          if (document.exitFullscreen) document.exitFullscreen();
          else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        }
      };
      document.addEventListener("fullscreenchange", updateHeaderTexts);
      document.addEventListener("webkitfullscreenchange", updateHeaderTexts);
    }

    if (simToggle && simBar) {
      simToggle.onclick = function () {
        var isHidden = simBar.style.display === "none";
        simBar.style.display = isHidden ? "block" : "none";
      };
    }

    if (simApply) {
      simApply.onclick = function () {
        var dInput = document.getElementById("muralSimDate");
        var tInput = document.getElementById("muralSimTime");
        var parsed = buildDateFromInputs(dInput ? dInput.value : "", tInput ? tInput.value : "");
        if (parsed) {
          simulatedDate = parsed;
          elapsedMs = 0;
          lastMinuteKey = "";
          refreshActiveProjects(true);
        }
      };
    }

    var presets = document.querySelectorAll(".mural-sim-preset");
    presets.forEach(function (btn) {
      btn.onclick = function () {
        var dVal = btn.getAttribute("data-date");
        var tVal = btn.getAttribute("data-time");
        var dInput = document.getElementById("muralSimDate");
        var tInput = document.getElementById("muralSimTime");
        if (dInput) dInput.value = dVal;
        if (tInput) tInput.value = tVal;
        var parsed = buildDateFromInputs(dVal, tVal);
        if (parsed) {
          simulatedDate = parsed;
          elapsedMs = 0;
          lastMinuteKey = "";
          refreshActiveProjects(true);
        }
      };
    });

    if (simReset) {
      simReset.onclick = resetSimulation;
    }

    // Atalhos de teclado úteis em TV/Apresentação (Setas e Espaço)
    document.addEventListener("keydown", function (e) {
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/i.test(e.target.tagName)) return;
      if (e.key === "ArrowRight") nextProject();
      else if (e.key === "ArrowLeft") prevProject();
      else if (e.key === " ") {
        e.preventDefault();
        isPaused = !isPaused;
        updateHeaderTexts();
        renderQueue();
      }
    });

    // Sincronização em tempo real entre abas
    window.addEventListener("storage", function (e) {
      if (e.key === "lang" && e.newValue && e.newValue !== lang) {
        lang = e.newValue;
        applyFilterAndRender(false);
      }
      if (e.key === "theme" && e.newValue && e.newValue !== theme) {
        theme = e.newValue;
        applyTheme();
        updateHeaderTexts();
      }
    });
  }

  readUrlParams();
  bindEvents();
  refreshActiveProjects(true);
  startLoop();
})();
