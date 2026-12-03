/* ===== SENAI Workshop 2026 — Relatório de Avaliações (Geral, Por Turma, Por Curso) ===== */
(function () {
  "use strict";

  var S = window.SITE || {};

  function store(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      localStorage.setItem(k, v);
    } catch (e) {
      return null;
    }
  }

  var theme = store("theme") || "dark";
  function applyTheme() {
    document.documentElement.setAttribute("data-theme", theme);
    var btn = document.getElementById("relThemeBtn");
    if (btn) btn.textContent = "Tema " + (theme === "dark" ? "☀" : "☾");
  }
  applyTheme();

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function tr(x) {
    return x && typeof x === "object" ? (x.pt || x.en || "") : (x || "");
  }

  function normalizeText(s) {
    return String(s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, "");
  }

  function formatMembers(p) {
    if (!p) return "";
    var list = p.integrantes || p.participantes;
    if (Array.isArray(list)) {
      return list.map(function (n) { return String(n).trim(); }).filter(Boolean).join(", ");
    }
    if (typeof list === "string") return list.trim();
    return "";
  }

  function getApiUrl() {
    var custom = store("custom_sheets_url");
    if (custom && custom.trim()) return custom.trim();
    if (S.googleSheetsUrl && S.googleSheetsUrl.trim()) return S.googleSheetsUrl.trim();
    return "";
  }

  function fetchJsonp(url) {
    return new Promise(function (resolve, reject) {
      var cbName = "rel_cb_" + Math.round(100000 * Math.random());
      var script = document.createElement("script");
      var sep = url.indexOf("?") === -1 ? "?" : "&";
      script.src = url + sep + "callback=" + cbName + "&t=" + Date.now();

      var timer = setTimeout(function () {
        cleanup();
        reject(new Error("Timeout ao carregar notas"));
      }, 12000);

      function cleanup() {
        if (timer) clearTimeout(timer);
        if (script.parentNode) script.parentNode.removeChild(script);
        delete window[cbName];
      }

      window[cbName] = function (data) {
        cleanup();
        resolve(data);
      };

      script.onerror = function () {
        cleanup();
        reject(new Error("Falha ao carregar script JSONP"));
      };

      document.body.appendChild(script);
    });
  }

  /* ----- Monta catálogo base a partir de window.SITE.cursos ----- */
  function buildBaseProjects() {
    var cursos = S.cursos || {};
    var list = [];
    Object.keys(cursos).forEach(function (courseKey) {
      var c = cursos[courseKey];
      if (!c || !Array.isArray(c.projetos)) return;
      var courseName = tr(c.nome);
      c.projetos.forEach(function (p, idx) {
        list.push({
          id: String(p.id || (courseKey + "-" + (idx + 1))),
          nome: String(p.nome || ""),
          turma: String(p.turma || "Sem turma").trim(),
          courseKey: courseKey,
          courseName: courseName,
          integrantes: formatMembers(p),
          orderIndex: list.length,
          apresentacao: 0,
          solucaoTecnica: 0,
          mediaGeral: 0,
          totalVotos: 0,
          avaliado: false
        });
      });
    });
    return list;
  }

  /* ----- Agrega avaliações retornadas pela API (?debug=1 ou todos/top5) ----- */
  function applyRatingsFromApi(projects, json) {
    if (!json || json.status !== "success") return;

    var byId = {};
    var byNormName = {};
    projects.forEach(function (p) {
      byId[String(p.id).toLowerCase()] = p;
      byNormName[normalizeText(p.nome)] = p;
    });

    // 1. Se vier lista completa de avaliações em json.debug.avaliacoesEncontradas (doGet?debug=1)
    if (json.debug && Array.isArray(json.debug.avaliacoesEncontradas)) {
      var acc = {};
      json.debug.avaliacoesEncontradas.forEach(function (row) {
        var ap = Number(row.notaApresentacao) || 0;
        var sol = Number(row.notaSolucao) || 0;
        if (ap <= 0 && sol <= 0) return;

        var idKey = String(row.projId || "").toLowerCase().trim();
        var chKey = String(row.chaveNormalizada || "").toLowerCase().trim();
        var nameKey = normalizeText(row.projNome || "");

        var target = byId[idKey] || byId[chKey] || byNormName[nameKey] || null;
        if (!target) return;

        if (!acc[target.id]) {
          acc[target.id] = { somaAp: 0, qtdAp: 0, somaSol: 0, qtdSol: 0 };
        }
        if (ap > 0) {
          acc[target.id].somaAp += ap;
          acc[target.id].qtdAp++;
        }
        if (sol > 0) {
          acc[target.id].somaSol += sol;
          acc[target.id].qtdSol++;
        }
      });

      projects.forEach(function (p) {
        var a = acc[p.id];
        if (!a) return;
        var mAp = a.qtdAp > 0 ? a.somaAp / a.qtdAp : 0;
        var mSol = a.qtdSol > 0 ? a.somaSol / a.qtdSol : 0;
        var mGeral = (a.qtdAp > 0 && a.qtdSol > 0) ? (mAp + mSol) / 2 : (a.qtdAp > 0 ? mAp : mSol);
        p.apresentacao = Number(mAp.toFixed(2));
        p.solucaoTecnica = Number(mSol.toFixed(2));
        p.mediaGeral = Number(mGeral.toFixed(2));
        p.totalVotos = Math.max(a.qtdAp, a.qtdSol);
        p.avaliado = p.totalVotos > 0;
      });
      return;
    }

    // 2. Fallback: mescla top5/bottom5 caso debug não esteja disponível
    var courseMap = {
      ds: json.ds,
      eletroeletronica: json.ele || json.eletro || json.eletroeletronica,
      mecatronica: json.mec
    };
    Object.keys(courseMap).forEach(function (ck) {
      var cData = courseMap[ck];
      if (!cData) return;
      [cData.top5, cData.bottom5].forEach(function (bucket) {
        if (!bucket || !Array.isArray(bucket.projetos)) return;
        bucket.projetos.forEach(function (rawName, i) {
          var cleanName = String(rawName || "").replace(/^\d+º\s*/, "").trim();
          var target = byNormName[normalizeText(cleanName)];
          if (!target || target.avaliado) return;
          var ap = Number((bucket.apresentacao && bucket.apresentacao[i]) || 0);
          var sol = Number((bucket.solucaoTecnica && bucket.solucaoTecnica[i]) || 0);
          var med = Number((bucket.medias && bucket.medias[i]) || 0);
          var vot = Number((bucket.votos && bucket.votos[i]) || 0);
          if (vot > 0 || ap > 0 || sol > 0 || med > 0) {
            target.apresentacao = ap;
            target.solucaoTecnica = sol;
            target.mediaGeral = med || Number(((ap + sol) / 2).toFixed(2));
            target.totalVotos = vot;
            target.avaliado = true;
          }
        });
      });
    });
  }

  /* ----- Estado da Página ----- */
  var state = {
    mode: "geral", // 'geral' | 'turma' | 'curso'
    subFilter: "__all__",
    sort: "nota", // 'nota' | 'codigo' | 'nome'
    showMembers: true,
    projects: buildBaseProjects(),
    isLive: false,
    lastUpdated: new Date()
  };

  function getUniqueTurmas() {
    var seen = {};
    var list = [];
    state.projects.forEach(function (p) {
      if (!seen[p.turma]) {
        seen[p.turma] = true;
        list.push(p.turma);
      }
    });
    return list;
  }

  function getUniqueCursos() {
    var seen = {};
    var list = [];
    state.projects.forEach(function (p) {
      if (!seen[p.courseKey]) {
        seen[p.courseKey] = true;
        list.push({ key: p.courseKey, name: p.courseName });
      }
    });
    return list;
  }

  function sortProjects(arr) {
    var copy = arr.slice();
    if (state.sort === "nota") {
      copy.sort(function (a, b) {
        if (b.avaliado !== a.avaliado) return b.avaliado ? 1 : -1;
        if (b.mediaGeral !== a.mediaGeral) return b.mediaGeral - a.mediaGeral;
        if (b.totalVotos !== a.totalVotos) return b.totalVotos - a.totalVotos;
        return a.nome.localeCompare(b.nome, "pt-BR");
      });
    } else if (state.sort === "nome") {
      copy.sort(function (a, b) {
        return a.nome.localeCompare(b.nome, "pt-BR");
      });
    } else {
      copy.sort(function (a, b) {
        return a.orderIndex - b.orderIndex;
      });
    }
    return copy;
  }

  function fmtScore(val, avaliado) {
    if (!avaliado) return '<span class="rel-score-pill empty">—</span>';
    return '<span class="rel-score-pill">' + val.toFixed(2) + '</span>';
  }

  function fmtMedia(val, avaliado) {
    if (!avaliado) return '<span class="rel-score-pill empty">Sem nota</span>';
    return '<span class="rel-score-pill media">' + val.toFixed(2) + '</span>';
  }

  function updateSubFilterUI() {
    var wrap = document.getElementById("relSubFilterWrap");
    var label = document.getElementById("relSubFilterLabel");
    var select = document.getElementById("relSubFilterSelect");
    if (!wrap || !select) return;

    if (state.mode === "geral") {
      wrap.style.display = "none";
      return;
    }

    wrap.style.display = "inline-flex";
    var optionsHtml = "";
    if (state.mode === "turma") {
      if (label) label.textContent = "Turma:";
      optionsHtml = '<option value="__all__">Todas as Turmas (1 por página)</option>';
      getUniqueTurmas().forEach(function (t) {
        optionsHtml += '<option value="' + esc(t) + '">' + esc(t) + '</option>';
      });
    } else {
      if (label) label.textContent = "Curso:";
      optionsHtml = '<option value="__all__">Todos os Cursos (1 por página)</option>';
      getUniqueCursos().forEach(function (c) {
        optionsHtml += '<option value="' + esc(c.key) + '">' + esc(c.name) + '</option>';
      });
    }

    select.innerHTML = optionsHtml;
    select.value = state.subFilter;
    if (select.value !== state.subFilter) {
      state.subFilter = "__all__";
      select.value = "__all__";
    }
  }

  function computeStats(list) {
    var total = list.length;
    var avaliados = list.filter(function (p) { return p.avaliado; });
    var totalVotos = list.reduce(function (acc, p) { return acc + p.totalVotos; }, 0);
    var somaMedias = avaliados.reduce(function (acc, p) { return acc + p.mediaGeral; }, 0);
    var media = avaliados.length > 0 ? (somaMedias / avaliados.length) : 0;
    return {
      total: total,
      avaliados: avaliados.length,
      totalVotos: totalVotos,
      media: media
    };
  }

  function renderTableHTML(list, showTurmaCol) {
    var sorted = sortProjects(list);
    var rows = sorted.map(function (p, idx) {
      return '<tr>' +
        '<td class="rel-col-num">' + (idx + 1) + '</td>' +
        '<td>' +
        '<div class="rel-proj-name"><span class="rel-proj-id">' + esc(p.id.toUpperCase()) + '</span>' + esc(p.nome) + '</div>' +
        (state.showMembers && p.integrantes ? '<div class="rel-proj-members">' + esc(p.integrantes) + '</div>' : '') +
        '</td>' +
        (showTurmaCol ? '<td><span class="rel-turma-tag">' + esc(p.turma) + '</span></td>' : '') +
        '<td class="rel-col-num">' + fmtScore(p.apresentacao, p.avaliado) + '</td>' +
        '<td class="rel-col-num">' + fmtScore(p.solucaoTecnica, p.avaliado) + '</td>' +
        '<td class="rel-col-num">' + fmtMedia(p.mediaGeral, p.avaliado) + '</td>' +
        '<td class="rel-col-num">' + (p.avaliado ? p.totalVotos : '0') + '</td>' +
        '</tr>';
    }).join("");

    return '<div class="rel-table-wrap">' +
      '<table class="rel-table">' +
      '<thead><tr>' +
      '<th class="rel-col-num">#</th>' +
      '<th>Projeto' + (state.showMembers ? ' / Integrantes' : '') + '</th>' +
      (showTurmaCol ? '<th>Turma</th>' : '') +
      '<th class="rel-col-num">Apresentação</th>' +
      '<th class="rel-col-num">Solução Técnica</th>' +
      '<th class="rel-col-num">Média Final</th>' +
      '<th class="rel-col-num">Votos</th>' +
      '</tr></thead>' +
      '<tbody>' + rows + '</tbody>' +
      '</table>' +
      '</div>';
  }

  function renderReport() {
    var docTitle = document.getElementById("relDocTitle");
    var docScope = document.getElementById("relDocScope");
    var docTime = document.getElementById("relDocTimestamp");
    var kpiGrid = document.getElementById("relKpiGrid");
    var content = document.getElementById("relContent");

    var visibleProjects = state.projects;
    var sections = [];

    if (state.mode === "geral") {
      if (docTitle) docTitle.textContent = "Relatório Geral de Avaliações — Workshop SENAI 2026";
      if (docScope) docScope.textContent = "Geral (3 Cursos · 6 Turmas · Todos os Projetos)";
      getUniqueCursos().forEach(function (c) {
        var list = state.projects.filter(function (p) { return p.courseKey === c.key; });
        sections.push({
          title: c.name,
          badgeText: c.key === "ds" ? "DS" : (c.key === "eletroeletronica" ? "ELE" : "MEC"),
          badgeClass: c.key,
          list: list,
          showTurmaCol: true,
          pageBreak: false
        });
      });
    } else if (state.mode === "curso") {
      var cursos = getUniqueCursos();
      var chosenCursos = state.subFilter === "__all__"
        ? cursos
        : cursos.filter(function (c) { return c.key === state.subFilter; });

      visibleProjects = state.projects.filter(function (p) {
        return chosenCursos.some(function (c) { return c.key === p.courseKey; });
      });

      if (docTitle) docTitle.textContent = "Relatório de Avaliações por Curso — Workshop SENAI 2026";
      if (docScope) {
        docScope.textContent = state.subFilter === "__all__"
          ? "Por Curso (Todos os Cursos — 1 curso por página)"
          : "Curso: " + (chosenCursos[0] ? chosenCursos[0].name : "");
      }

      chosenCursos.forEach(function (c, idx) {
        var list = state.projects.filter(function (p) { return p.courseKey === c.key; });
        sections.push({
          title: c.name,
          badgeText: c.key === "ds" ? "DS" : (c.key === "eletroeletronica" ? "ELE" : "MEC"),
          badgeClass: c.key,
          list: list,
          showTurmaCol: true,
          pageBreak: state.subFilter === "__all__" && idx > 0
        });
      });
    } else {
      var turmas = getUniqueTurmas();
      var chosenTurmas = state.subFilter === "__all__"
        ? turmas
        : turmas.filter(function (t) { return t === state.subFilter; });

      visibleProjects = state.projects.filter(function (p) {
        return chosenTurmas.indexOf(p.turma) !== -1;
      });

      if (docTitle) docTitle.textContent = "Relatório de Avaliações por Turma — Workshop SENAI 2026";
      if (docScope) {
        docScope.textContent = state.subFilter === "__all__"
          ? "Por Turma (Todas as Turmas — 1 turma por página)"
          : "Turma: " + (chosenTurmas[0] || "");
      }

      chosenTurmas.forEach(function (t, idx) {
        var list = state.projects.filter(function (p) { return p.turma === t; });
        var firstCourse = list[0] ? list[0].courseName : "";
        var firstCourseKey = list[0] ? list[0].courseKey : "turma";
        sections.push({
          title: "Turma " + t + (firstCourse ? " — " + firstCourse : ""),
          badgeText: t,
          badgeClass: firstCourseKey,
          list: list,
          showTurmaCol: false,
          pageBreak: state.subFilter === "__all__" && idx > 0
        });
      });
    }

    if (docTime) {
      docTime.textContent = state.lastUpdated.toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    }

    var stats = computeStats(visibleProjects);
    if (kpiGrid) {
      kpiGrid.innerHTML =
        '<div class="rel-kpi-card"><div class="rel-kpi-label">Projetos Listados</div><div class="rel-kpi-value">' + stats.total + '</div><div class="rel-kpi-sub">' + sections.length + ' seção(ões)</div></div>' +
        '<div class="rel-kpi-card"><div class="rel-kpi-label">Projetos Avaliados</div><div class="rel-kpi-value">' + stats.avaliados + ' / ' + stats.total + '</div><div class="rel-kpi-sub">Com pelo menos 1 voto</div></div>' +
        '<div class="rel-kpi-card"><div class="rel-kpi-label">Total de Avaliações</div><div class="rel-kpi-value">' + stats.totalVotos + '</div><div class="rel-kpi-sub">Votos computados</div></div>' +
        '<div class="rel-kpi-card"><div class="rel-kpi-label">Média Geral</div><div class="rel-kpi-value">' + (stats.avaliados > 0 ? stats.media.toFixed(2) : '—') + '</div><div class="rel-kpi-sub">Escala de 0.00 a 5.00</div></div>';
    }

    if (content) {
      content.innerHTML = sections.map(function (sec) {
        var secStats = computeStats(sec.list);
        var turmaBreakdownHtml = "";
        if (sec.showTurmaCol) {
          var turmaMap = {};
          var turmaOrder = [];
          sec.list.forEach(function (p) {
            if (!turmaMap[p.turma]) {
              turmaMap[p.turma] = [];
              turmaOrder.push(p.turma);
            }
            turmaMap[p.turma].push(p);
          });
          if (turmaOrder.length > 0) {
            turmaBreakdownHtml = '<div class="rel-turma-breakdown">' +
              '<span class="rel-turma-breakdown-label">Votos por turma:</span>' +
              turmaOrder.map(function (tName) {
                var tStats = computeStats(turmaMap[tName]);
                return '<span class="rel-turma-breakdown-item">' +
                  '<strong>' + esc(tName) + ':</strong> ' + tStats.totalVotos + ' voto' + (tStats.totalVotos === 1 ? '' : 's') +
                  (tStats.avaliados > 0 ? ' · média ' + tStats.media.toFixed(2) : '') +
                  '</span>';
              }).join("") +
              '</div>';
          }
        }
        return '<article class="rel-section-card' + (sec.pageBreak ? ' page-break-before' : '') + '">' +
          '<div class="rel-section-header">' +
          '<div class="rel-section-title-wrap">' +
          '<span class="rel-badge-curso ' + esc(sec.badgeClass) + '">' + esc(sec.badgeText) + '</span>' +
          '<h3 class="rel-section-title">' + esc(sec.title) + '</h3>' +
          '</div>' +
          '<div class="rel-section-stats">' +
          '<span>Projetos: <strong>' + secStats.total + '</strong></span>' +
          '<span>Avaliados: <strong>' + secStats.avaliados + '</strong></span>' +
          '<span>Votos: <strong>' + secStats.totalVotos + '</strong></span>' +
          '<span>Média: <strong>' + (secStats.avaliados > 0 ? secStats.media.toFixed(2) : '—') + '</strong></span>' +
          '</div>' +
          '</div>' +
          turmaBreakdownHtml +
          renderTableHTML(sec.list, sec.showTurmaCol) +
          '</article>';
      }).join("");
    }
  }

  function updateStatusPill(live, text) {
    var pill = document.getElementById("relStatusPill");
    var txt = document.getElementById("relStatusText");
    if (pill) {
      pill.classList.remove("is-live", "is-offline");
      pill.classList.add(live ? "is-live" : "is-offline");
    }
    if (txt) txt.textContent = text;
  }

  async function loadRatings() {
    var apiUrl = getApiUrl();
    if (!apiUrl) {
      updateStatusPill(false, "Sem URL da planilha");
      renderReport();
      return;
    }

    updateStatusPill(false, "Carregando notas...");
    var debugUrl = apiUrl + (apiUrl.indexOf("?") === -1 ? "?" : "&") + "debug=1";
    var json = null;

    try {
      var res = await fetch(debugUrl, { method: "GET" });
      if (res.ok) json = await res.json();
    } catch (e) { }

    if (!json) {
      try {
        json = await fetchJsonp(debugUrl);
      } catch (e) { }
    }

    state.projects = buildBaseProjects();
    state.lastUpdated = new Date();

    if (json && json.status === "success") {
      applyRatingsFromApi(state.projects, json);
      state.isLive = true;
      updateStatusPill(true, "Notas sincronizadas");
    } else {
      state.isLive = false;
      updateStatusPill(false, "Modo offline (sem notas)");
    }

    renderReport();
  }

  function bindEvents() {
    var tabs = document.querySelectorAll(".rel-mode-tab");
    tabs.forEach(function (tab) {
      tab.onclick = function () {
        tabs.forEach(function (t) {
          t.classList.remove("active");
          t.setAttribute("aria-selected", "false");
        });
        tab.classList.add("active");
        tab.setAttribute("aria-selected", "true");
        state.mode = tab.getAttribute("data-mode") || "geral";
        state.subFilter = "__all__";
        updateSubFilterUI();
        renderReport();
      };
    });

    var subSelect = document.getElementById("relSubFilterSelect");
    if (subSelect) {
      subSelect.onchange = function () {
        state.subFilter = subSelect.value || "__all__";
        renderReport();
      };
    }

    var sortSelect = document.getElementById("relSortSelect");
    if (sortSelect) {
      sortSelect.onchange = function () {
        state.sort = sortSelect.value || "nota";
        renderReport();
      };
    }

    var chk = document.getElementById("relShowMembersChk");
    if (chk) {
      chk.onchange = function () {
        state.showMembers = !!chk.checked;
        renderReport();
      };
    }

    var printBtn = document.getElementById("relPrintBtn");
    if (printBtn) {
      printBtn.onclick = function () {
        window.print();
      };
    }

    var refreshBtn = document.getElementById("relRefreshBtn");
    if (refreshBtn) {
      refreshBtn.onclick = loadRatings;
    }

    var themeBtn = document.getElementById("relThemeBtn");
    if (themeBtn) {
      themeBtn.onclick = function () {
        theme = theme === "dark" ? "light" : "dark";
        store("theme", theme);
        applyTheme();
      };
    }
  }

  bindEvents();
  updateSubFilterUI();
  renderReport();
  loadRatings();
})();
