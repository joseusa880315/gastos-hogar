/**
 * Gastos del Hogar - App
 * Datos guardados en localStorage.
 */
(function () {
  'use strict';

  // -------------------- CONFIG --------------------
  var STORAGE_KEY = 'gastos_hogar_v1';

  var CATEGORIES = [
    { id: 'alimentacion',   name: 'Alimentación',        icon: '🛒', color: '#4f9a6e', soft: '#eaf5ee' },
    { id: 'servicios',      name: 'Servicios',           icon: '💡', color: '#e8a44a', soft: '#fbf3e3' },
    { id: 'vivienda',       name: 'Vivienda / Renta',    icon: '🏠', color: '#6a9bd8', soft: '#edf3fb' },
    { id: 'transporte',     name: 'Transporte',          icon: '🚗', color: '#7a8fd6', soft: '#eef1fa' },
    { id: 'salud',          name: 'Salud',               icon: '💊', color: '#d97a7a', soft: '#faeeee' },
    { id: 'educacion',      name: 'Educación',           icon: '📚', color: '#8a7ad6', soft: '#f2effa' },
    { id: 'limpieza',       name: 'Limpieza y hogar',    icon: '🧼', color: '#4fb0a3', soft: '#eaf7f5' },
    { id: 'ropa',           name: 'Ropa y calzado',      icon: '👕', color: '#d68ab3', soft: '#faeff5' },
    { id: 'mascotas',       name: 'Mascotas',            icon: '🐾', color: '#b08a6a', soft: '#f7f2ee' },
    { id: 'entretenimiento',name: 'Entretenimiento',     icon: '🎬', color: '#e28b6d', soft: '#fbeeea' },
    { id: 'ahorro',         name: 'Ahorro',              icon: '💰', color: '#5aa87a', soft: '#ecf6f0' },
    { id: 'otros',          name: 'Otros',               icon: '📦', color: '#8a9590', soft: '#f2f4f3' }
  ];

  var CATEGORY_MAP = {};
  CATEGORIES.forEach(function (c) { CATEGORY_MAP[c.id] = c; });

  // -------------------- STATE --------------------
  var state = {
    expenses: loadExpenses(),
    currentView: 'resumen',
    selectedMonth: getCurrentMonth(),
    editingId: null,
    pendingDeleteId: null,
    activeModule: null
  };

  // -------------------- ELEMENTS --------------------
  var $ = function (id) { return document.getElementById(id); };

  var monthFilter = $('monthFilter');
  var viewTitle = $('viewTitle');
  var greetingText = $('greetingText');
  var sidebarMonthTotal = $('sidebarMonthTotal');
  var quickAddBtn = $('quickAddBtn');

  var expenseForm = $('expenseForm');
  var expenseIdInput = $('expenseId');
  var amountInput = $('amount');
  var categoryInput = $('category');
  var dateInput = $('date');
  var paymentInput = $('payment');
  var descriptionInput = $('description');
  var notesInput = $('notes');
  var saveExpenseLabel = $('saveExpenseLabel');
  var cancelEditBtn = $('cancelEditBtn');

  var filterCategory = $('filterCategory');
  var searchInput = $('searchInput');

  var confirmModal = $('confirmModal');
  var confirmOk = $('confirmOk');
  var confirmCancel = $('confirmCancel');

  var moduleModal = $('moduleModal');
  var moduleModalClose = $('moduleModalClose');

  var toastEl = $('toast');

  // -------------------- UTIL --------------------
  function uid() {
    return 'g_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function loadExpenses() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveExpenses() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.expenses));
  }

  function getCurrentMonth() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  }

  function todayISO() {
    var d = new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function monthFromDate(dateStr) {
    return (dateStr || '').slice(0, 7);
  }

  function formatMoney(amount) {
    var n = Number(amount) || 0;
    return '$' + n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function formatMoneyCompact(amount) {
    var n = Number(amount) || 0;
    if (Math.abs(n) >= 1000000) {
      return '$' + (n / 1000000).toLocaleString('es-MX', { maximumFractionDigits: 1 }) + 'M';
    }
    return formatMoney(n);
  }

  function formatDateLong(dateStr) {
    if (!dateStr) return '';
    var parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function formatDateShort(dateStr) {
    if (!dateStr) return '';
    var parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
  }

  function monthLabel(monthStr) {
    if (!monthStr) return '';
    var parts = monthStr.split('-');
    if (parts.length !== 2) return monthStr;
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, 1);
    var label = d.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
    return label.charAt(0).toUpperCase() + label.slice(1);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getCategory(id) {
    return CATEGORY_MAP[id] || CATEGORY_MAP.otros;
  }

  function getMonthExpenses() {
    return state.expenses.filter(function (e) { return monthFromDate(e.date) === state.selectedMonth; });
  }

  function sortByDateDesc(list) {
    return list.slice().sort(function (a, b) {
      if (a.date === b.date) return (b.createdAt || 0) - (a.createdAt || 0);
      return (a.date < b.date ? 1 : -1);
    });
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }
  // -------------------- GREETING --------------------
  function setGreeting() {
    var h = new Date().getHours();
    var text = 'Buenos días';
    if (h >= 12 && h < 19) text = 'Buenas tardes';
    else if (h >= 19 || h < 5) text = 'Buenas noches';
    greetingText.textContent = text;
  }

  // -------------------- NAVIGATION --------------------
  var viewTitles = {
    resumen: 'Resumen',
    registrar: 'Registrar gasto',
    historial: 'Historial',
    modulos: 'Por módulo'
  };

  function goToView(view, options) {
    state.currentView = view;
    document.querySelectorAll('.view').forEach(function (el) {
      el.classList.toggle('active', el.id === 'view-' + view);
    });
    document.querySelectorAll('.nav-item[data-view]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-view') === view);
    });
    document.querySelectorAll('.drawer-item[data-view]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-view') === view);
    });
    viewTitle.textContent = viewTitles[view] || 'Resumen';
    closeDrawer();
    if (view === 'resumen') renderResumen();
    if (view === 'registrar') {
      if (!options || !options.preserveForm) {
        // keep form as-is when editing; otherwise no-op
      }
      syncDateDefault();
    }
    if (view === 'historial') renderHistorial();
    if (view === 'modulos') renderModulos();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openDrawer() {
    var overlay = $('drawerOverlay');
    overlay.classList.add('show');
    overlay.setAttribute('aria-hidden', 'false');
    $('mobileMenuBtn').setAttribute('aria-expanded', 'true');
  }
  function closeDrawer() {
    var overlay = $('drawerOverlay');
    overlay.classList.remove('show');
    overlay.setAttribute('aria-hidden', 'true');
    $('mobileMenuBtn').setAttribute('aria-expanded', 'false');
  }

  // -------------------- RENDER: RESUMEN --------------------
  function renderResumen() {
    var monthExpenses = getMonthExpenses();
    var total = monthExpenses.reduce(function (s, e) { return s + (Number(e.amount) || 0); }, 0);
    var today = todayISO();
    var todayExpenses = monthExpenses.filter(function (e) { return e.date === today; });
    var todayTotal = todayExpenses.reduce(function (s, e) { return s + (Number(e.amount) || 0); }, 0);

    var parts = state.selectedMonth.split('-');
    var daysInMonth = new Date(Number(parts[0]), Number(parts[1]), 0).getDate();
    var isCurrent = state.selectedMonth === getCurrentMonth();
    var dayDivisor = isCurrent ? Math.max(1, new Date().getDate()) : daysInMonth;
    var avg = total / dayDivisor;

    $('statMonthTotal').textContent = formatMoney(total);
    $('statMonthBadge').textContent = monthLabel(state.selectedMonth).split(' ')[0];
    $('statMonthMeta').textContent = monthExpenses.length + (monthExpenses.length === 1 ? ' movimiento' : ' movimientos');
    $('statTodayTotal').textContent = formatMoney(todayTotal);
    $('statTodayMeta').textContent = todayExpenses.length + (todayExpenses.length === 1 ? ' movimiento' : ' movimientos');
    $('statDailyAvg').textContent = formatMoney(avg);

    sidebarMonthTotal.textContent = formatMoneyCompact(total);

    // Top module
    var byCat = totalsByCategory(monthExpenses);
    var top = null;
    byCat.forEach(function (item) { if (!top || item.total > top.total) top = item; });
    if (top && top.total > 0) {
      $('statTopModule').textContent = top.category.name;
      $('statTopModuleAmount').textContent = formatMoney(top.total);
    } else {
      $('statTopModule').textContent = '—';
      $('statTopModuleAmount').textContent = 'Sin datos';
    }

    renderChart(byCat, total);
    renderRecent(monthExpenses);
  }

  function totalsByCategory(expenses) {
    var map = {};
    CATEGORIES.forEach(function (c) { map[c.id] = 0; });
    expenses.forEach(function (e) {
      var id = CATEGORY_MAP[e.category] ? e.category : 'otros';
      map[id] += Number(e.amount) || 0;
    });
    return CATEGORIES.map(function (c) {
      return { category: c, total: map[c.id] || 0 };
    }).filter(function (item) { return item.total > 0; }).sort(function (a, b) { return b.total - a.total; });
  }

  function renderChart(byCat, total) {
    var chart = $('barChart');
    var empty = $('emptyChart');
    if (!byCat.length || total <= 0) {
      chart.innerHTML = '';
      chart.style.display = 'none';
      empty.classList.add('show');
      return;
    }
    empty.classList.remove('show');
    chart.style.display = 'flex';
    var max = byCat[0].total || 1;
    chart.innerHTML = byCat.map(function (item) {
      var pct = (item.total / max) * 100;
      return '<div class="bar-row">' +
        '<div class="bar-label">' +
          '<span class="bar-dot" style="background:' + item.category.color + '"></span>' +
          '<span class="bar-name" title="' + escapeHtml(item.category.name) + '">' + escapeHtml(item.category.name) + '</span>' +
        '</div>' +
        '<div class="bar-track" aria-hidden="true">' +
          '<div class="bar-fill" style="width:' + pct.toFixed(2) + '%;background:' + item.category.color + '"></div>' +
        '</div>' +
        '<div class="bar-amount">' + formatMoney(item.total) + '</div>' +
      '</div>';
    }).join('');
  }

  function renderRecent(monthExpenses) {
    var list = $('recentList');
    var empty = $('emptyRecent');
    var recent = sortByDateDesc(monthExpenses).slice(0, 6);
    if (!recent.length) {
      list.innerHTML = '';
      empty.classList.add('show');
      return;
    }
    empty.classList.remove('show');
    list.innerHTML = recent.map(function (e) {
      var cat = getCategory(e.category);
      return '<li class="recent-item">' +
        '<div class="recent-icon" style="background:' + cat.soft + ';color:' + cat.color + '" aria-hidden="true">' + cat.icon + '</div>' +
        '<div class="recent-info">' +
          '<p class="recent-name" title="' + escapeHtml(e.description) + '">' + escapeHtml(e.description) + '</p>' +
          '<p class="recent-meta">' + escapeHtml(cat.name) + ' · ' + formatDateShort(e.date) + '</p>' +
        '</div>' +
        '<div class="recent-amount">' + formatMoney(e.amount) + '</div>' +
      '</li>';
    }).join('');
  }
  // -------------------- RENDER: HISTORIAL --------------------
  function renderHistorial() {
    var monthExpenses = getMonthExpenses();
    var catFilter = filterCategory.value || 'all';
    var q = (searchInput.value || '').trim().toLowerCase();

    var filtered = monthExpenses.filter(function (e) {
      if (catFilter !== 'all' && e.category !== catFilter) return false;
      if (q) {
        var hay = (e.description + ' ' + (e.notes || '') + ' ' + getCategory(e.category).name + ' ' + (e.payment || '')).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
    filtered = sortByDateDesc(filtered);

    var total = filtered.reduce(function (s, e) { return s + (Number(e.amount) || 0); }, 0);
    $('historyCount').textContent = filtered.length + (filtered.length === 1 ? ' movimiento' : ' movimientos');
    $('historyTotal').textContent = 'Total: ' + formatMoney(total);
    $('historySubtitle').textContent = monthLabel(state.selectedMonth);

    var tbody = $('expenseTableBody');
    var empty = $('emptyHistory');
    if (!filtered.length) {
      tbody.innerHTML = '';
      empty.classList.add('show');
      return;
    }
    empty.classList.remove('show');
    tbody.innerHTML = filtered.map(function (e) {
      var cat = getCategory(e.category);
      return '<tr>' +
        '<td class="td-muted">' + formatDateShort(e.date) + '</td>' +
        '<td class="td-desc" title="' + escapeHtml(e.description) + '">' + escapeHtml(e.description) + '</td>' +
        '<td><span class="cat-pill"><span class="cat-pill-dot" style="background:' + cat.color + '"></span>' + escapeHtml(cat.name) + '</span></td>' +
        '<td class="td-muted">' + escapeHtml(e.payment || '—') + '</td>' +
        '<td class="td-amount">' + formatMoney(e.amount) + '</td>' +
        '<td class="td-actions">' +
          '<button class="action-btn" data-action="edit" data-id="' + escapeHtml(e.id) + '" aria-label="Editar gasto" title="Editar">' +
            '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20h4l10.2-10.2a1 1 0 0 0 0-1.4l-2.6-2.6a1 1 0 0 0-1.4 0L4 16v4z"/></svg>' +
          '</button>' +
          '<button class="action-btn action-btn-danger" data-action="delete" data-id="' + escapeHtml(e.id) + '" aria-label="Eliminar gasto" title="Eliminar">' +
            '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 7h14M9 7V5h6v2M8 7l1 12h6l1-12"/></svg>' +
          '</button>' +
        '</td>' +
      '</tr>';
    }).join('');
  }

  // -------------------- RENDER: MODULOS --------------------
  function renderModulos() {
    var monthExpenses = getMonthExpenses();
    var counts = {};
    var totals = {};
    CATEGORIES.forEach(function (c) { counts[c.id] = 0; totals[c.id] = 0; });
    monthExpenses.forEach(function (e) {
      var id = CATEGORY_MAP[e.category] ? e.category : 'otros';
      counts[id] += 1;
      totals[id] += Number(e.amount) || 0;
    });

    var grid = $('modulesGrid');
    grid.innerHTML = CATEGORIES.map(function (c) {
      var count = counts[c.id];
      var total = totals[c.id];
      var countLabel = count === 1 ? '1 movimiento' : count + ' movimientos';
      return '<button class="module-card" data-module="' + escapeHtml(c.id) + '" aria-label="Ver módulo ' + escapeHtml(c.name) + '">' +
        '<div class="module-card-top">' +
          '<div class="module-icon" style="background:' + c.soft + ';color:' + c.color + '">' + c.icon + '</div>' +
          '<span class="module-count">' + countLabel + '</span>' +
        '</div>' +
        '<p class="module-name">' + escapeHtml(c.name) + '</p>' +
        '<p class="module-amount">' + formatMoney(total) + '</p>' +
        '<p class="module-card-foot">' + (count > 0 ? 'Ver detalle →' : 'Sin gastos este mes') + '</p>' +
      '</button>';
    }).join('');
  }

  function openModuleModal(categoryId) {
    var cat = getCategory(categoryId);
    state.activeModule = categoryId;
    var items = sortByDateDesc(getMonthExpenses().filter(function (e) { return e.category === categoryId; }));
    var total = items.reduce(function (s, e) { return s + (Number(e.amount) || 0); }, 0);

    $('moduleModalTitle').textContent = cat.name;
    $('moduleModalSub').textContent = items.length + (items.length === 1 ? ' movimiento' : ' movimientos') + ' · ' + formatMoney(total) + ' · ' + monthLabel(state.selectedMonth);

    var list = $('moduleDetailList');
    var empty = $('moduleDetailEmpty');
    if (!items.length) {
      list.innerHTML = '';
      empty.classList.add('show');
    } else {
      empty.classList.remove('show');
      list.innerHTML = items.map(function (e) {
        return '<li class="module-detail-item">' +
          '<div class="module-detail-info">' +
            '<p class="module-detail-name">' + escapeHtml(e.description) + '</p>' +
            '<p class="module-detail-meta">' + formatDateLong(e.date) + (e.payment ? ' · ' + escapeHtml(e.payment) : '') + (e.notes ? ' · ' + escapeHtml(e.notes) : '') + '</p>' +
          '</div>' +
          '<div class="module-detail-amount">' + formatMoney(e.amount) + '</div>' +
        '</li>';
      }).join('');
    }

    moduleModal.classList.add('show');
    moduleModal.setAttribute('aria-hidden', 'false');
  }

  function closeModuleModal() {
    moduleModal.classList.remove('show');
    moduleModal.setAttribute('aria-hidden', 'true');
    state.activeModule = null;
  }
  // -------------------- FORM --------------------
  function populateCategorySelects() {
    var options = '<option value="">Selecciona un módulo</option>' + CATEGORIES.map(function (c) {
      return '<option value="' + escapeHtml(c.id) + '">' + escapeHtml(c.icon + ' ' + c.name) + '</option>';
    }).join('');
    categoryInput.innerHTML = options;

    var filterOptions = '<option value="all">Todos los módulos</option>' + CATEGORIES.map(function (c) {
      return '<option value="' + escapeHtml(c.id) + '">' + escapeHtml(c.name) + '</option>';
    }).join('');
    filterCategory.innerHTML = filterOptions;
  }

  function syncDateDefault() {
    if (!dateInput.value) dateInput.value = todayISO();
  }

  function clearErrors() {
    ['amount', 'category', 'date', 'description'].forEach(function (name) {
      var err = $('err-' + name);
      if (err) err.textContent = '';
      var field = $(name);
      if (field) field.classList.remove('has-error');
    });
  }

  function showError(name, msg) {
    var err = $('err-' + name);
    if (err) err.textContent = msg;
    var field = $(name);
    if (field) field.classList.add('has-error');
  }

  function validateForm() {
    clearErrors();
    var ok = true;
    var amount = parseFloat(amountInput.value);
    if (isNaN(amount) || amount <= 0) { showError('amount', 'Ingresa un monto mayor a 0.'); ok = false; }
    if (!categoryInput.value) { showError('category', 'Selecciona un módulo.'); ok = false; }
    if (!dateInput.value) { showError('date', 'Selecciona una fecha.'); ok = false; }
    var desc = descriptionInput.value.trim();
    if (!desc) { showError('description', 'Escribe una descripción.'); ok = false; }
    return ok;
  }

  function resetForm() {
    state.editingId = null;
    expenseIdInput.value = '';
    expenseForm.reset();
    dateInput.value = todayISO();
    clearErrors();
    saveExpenseLabel.textContent = 'Guardar gasto';
    cancelEditBtn.style.display = 'none';
  }

  function startEdit(id) {
    var expense = state.expenses.find(function (e) { return e.id === id; });
    if (!expense) return;
    state.editingId = id;
    expenseIdInput.value = id;
    amountInput.value = Number(expense.amount);
    categoryInput.value = expense.category;
    dateInput.value = expense.date;
    paymentInput.value = expense.payment || 'Efectivo';
    descriptionInput.value = expense.description || '';
    notesInput.value = expense.notes || '';
    saveExpenseLabel.textContent = 'Actualizar gasto';
    cancelEditBtn.style.display = 'inline-flex';
    clearErrors();
    goToView('registrar', { preserveForm: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;

    var payload = {
      amount: Math.round(parseFloat(amountInput.value) * 100) / 100,
      category: categoryInput.value,
      date: dateInput.value,
      payment: paymentInput.value,
      description: descriptionInput.value.trim(),
      notes: notesInput.value.trim()
    };

    if (state.editingId) {
      var idx = state.expenses.findIndex(function (x) { return x.id === state.editingId; });
      if (idx !== -1) {
        state.expenses[idx] = Object.assign({}, state.expenses[idx], payload, { updatedAt: Date.now() });
        saveExpenses();
        showToast('Gasto actualizado.');
      }
    } else {
      var expense = Object.assign({
        id: uid(),
        createdAt: Date.now(),
        updatedAt: Date.now()
      }, payload);
      state.expenses.push(expense);
      saveExpenses();
      showToast('Gasto guardado.');
    }

    var targetMonth = monthFromDate(payload.date);
    state.selectedMonth = targetMonth;
    monthFilter.value = targetMonth;

    resetForm();
    renderAll();
    goToView('historial');
  }

  // -------------------- DELETE --------------------
  function requestDelete(id) {
    state.pendingDeleteId = id;
    confirmModal.classList.add('show');
    confirmModal.setAttribute('aria-hidden', 'false');
  }
  function closeConfirm() {
    state.pendingDeleteId = null;
    confirmModal.classList.remove('show');
    confirmModal.setAttribute('aria-hidden', 'true');
  }
  function confirmDelete() {
    if (!state.pendingDeleteId) { closeConfirm(); return; }
    var before = state.expenses.length;
    state.expenses = state.expenses.filter(function (e) { return e.id !== state.pendingDeleteId; });
    if (state.expenses.length !== before) {
      saveExpenses();
      renderAll();
      showToast('Gasto eliminado.');
      if (state.editingId === state.pendingDeleteId) resetForm();
    }
    closeConfirm();
  }
  // -------------------- RENDER ALL / EVENTS --------------------
  function renderAll() {
    // Keep month filter in sync
    if (monthFilter.value !== state.selectedMonth) monthFilter.value = state.selectedMonth;
    renderResumen();
    if (state.currentView === 'historial') renderHistorial();
    if (state.currentView === 'modulos') renderModulos();
  }

  function bindEvents() {
    // Nav
    document.querySelectorAll('.nav-item[data-view]').forEach(function (btn) {
      btn.addEventListener('click', function () { goToView(btn.getAttribute('data-view')); });
    });
    document.querySelectorAll('.drawer-item[data-view]').forEach(function (btn) {
      btn.addEventListener('click', function () { goToView(btn.getAttribute('data-view')); });
    });

    // Mobile drawer
    $('mobileMenuBtn').addEventListener('click', openDrawer);
    $('drawerClose').addEventListener('click', closeDrawer);
    $('drawerOverlay').addEventListener('click', function (e) {
      if (e.target === $('drawerOverlay')) closeDrawer();
    });

    // Quick add
    quickAddBtn.addEventListener('click', function () {
      if (state.editingId) resetForm();
      goToView('registrar');
      setTimeout(function () { amountInput.focus(); }, 150);
    });

    // Month filter
    monthFilter.addEventListener('change', function () {
      state.selectedMonth = monthFilter.value || getCurrentMonth();
      renderAll();
    });

    // Form
    expenseForm.addEventListener('submit', handleSubmit);
    cancelEditBtn.addEventListener('click', function () {
      resetForm();
      showToast('Edición cancelada.');
    });

    // Filters
    filterCategory.addEventListener('change', renderHistorial);
    searchInput.addEventListener('input', renderHistorial);

    // History table actions (delegation)
    $('expenseTableBody').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-action]');
      if (!btn) return;
      var id = btn.getAttribute('data-id');
      var action = btn.getAttribute('data-action');
      if (action === 'edit') startEdit(id);
      if (action === 'delete') requestDelete(id);
    });

    // Empty state buttons
    $('emptyChartAdd').addEventListener('click', function () { goToView('registrar'); });
    $('emptyHistoryAdd').addEventListener('click', function () { goToView('registrar'); });

    // Go to historial link
    document.querySelectorAll('[data-goto]').forEach(function (btn) {
      btn.addEventListener('click', function () { goToView(btn.getAttribute('data-goto')); });
    });

    // Modules grid (delegation)
    $('modulesGrid').addEventListener('click', function (e) {
      var card = e.target.closest('[data-module]');
      if (!card) return;
      openModuleModal(card.getAttribute('data-module'));
    });

    // Module modal
    moduleModalClose.addEventListener('click', closeModuleModal);
    moduleModal.addEventListener('click', function (e) {
      if (e.target === moduleModal) closeModuleModal();
    });

    // Confirm modal
    confirmCancel.addEventListener('click', closeConfirm);
    confirmOk.addEventListener('click', confirmDelete);
    confirmModal.addEventListener('click', function (e) {
      if (e.target === confirmModal) closeConfirm();
    });

    // Keyboard escape
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeConfirm();
        closeModuleModal();
        closeDrawer();
      }
    });
  }

  // -------------------- SERVICE WORKER --------------------
  function registerSW() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () { /* noop */ });
      });
    }
  }

  // -------------------- INIT --------------------
  function init() {
    setGreeting();
    populateCategorySelects();
    monthFilter.value = state.selectedMonth;
    dateInput.value = todayISO();
    bindEvents();
    renderAll();
    registerSW();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
