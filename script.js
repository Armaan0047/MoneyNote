/* ===================================================
   MoneyNote — Simplified Budget & Hisab App Logic
   Features:
   - Compact Budget + Progress + Inline Edit
   - Quick Add / Edit Expense Modal
   - 2-Tab View (Expenses | Summary & Charts)
   - Paper Hisab Camera / Image Scanner (Tesseract OCR + Optional Gemini Vision)
     with full Review & Edit before saving
   - CSV & PDF Export + PWA Install
   =================================================== */

(function () {
  'use strict';

  /* ---------- Constants ---------- */
  const STORAGE_KEY = 'budgetPlanner_expenses';
  const BUDGET_KEY = 'budgetPlanner_budget';
  const GEMINI_KEY = 'budgetPlanner_geminiKey';
  const REMINDER_PREF_KEY = 'budgetPlanner_reminders';
  const SIX_HOURS_MS = 6 * 60 * 60 * 1000;

  const CATEGORIES = [
    'Food & Dining',
    'Transport',
    'Shopping',
    'Entertainment',
    'Bills & Utilities',
    'Health',
    'Education',
    'Travel',
    'Subscriptions',
    'Other',
  ];

  const CATEGORY_KEYWORDS = [
    {
      category: 'Food & Dining',
      words: [
        'doodh', 'milk', 'sabzi', 'sabji', 'aloo', 'pyaz', 'tamatar', 'roti', 'atta',
        'chawal', 'rice', 'dal', 'chai', 'tea', 'coffee', 'samosa', 'nashta', 'breakfast',
        'lunch', 'dinner', 'food', 'zomato', 'swiggy', 'hotel', 'restaurant', 'cafe',
        'kirana', 'ration', 'grocery', 'groceries', 'bread', 'egg', 'anda', 'paneer',
        'fruit', 'fruits', 'fal', 'mithai', 'sweet', 'snack', 'biscuit', 'maggi',
        'water', 'pani', 'oil', 'tel', 'sugar', 'cheeni', 'namak', 'chicken', 'mutton',
        'fish', 'butter', 'ghee', 'curd', 'dahi', 'juice', 'lassi', 'biryani', 'thali', 'tiffin'
      ],
    },
    {
      category: 'Transport',
      words: [
        'auto', 'rickshaw', 'cab', 'uber', 'ola', 'rapido', 'metro', 'bus', 'train',
        'ticket', 'petrol', 'diesel', 'fuel', 'cng', 'parking', 'toll', 'bike', 'car',
        'fare', 'kiraya', 'bhada', 'transport', 'puncture', 'service'
      ],
    },
    {
      category: 'Bills & Utilities',
      words: [
        'bijli', 'electricity', 'bill', 'recharge', 'mobile', 'jio', 'airtel', 'vi',
        'wifi', 'internet', 'broadband', 'gas', 'cylinder', 'lpg', 'rent', 'room',
        'maid', 'bai', 'maintenance', 'water bill', 'postpaid', 'dth', 'tata sky'
      ],
    },
    {
      category: 'Health',
      words: [
        'dawai', 'dawa', 'medicine', 'medical', 'pharmacy', 'chemist', 'doctor', 'dr',
        'clinic', 'hospital', 'test', 'lab', 'checkup', 'tablet', 'syrup', 'health'
      ],
    },
    {
      category: 'Shopping',
      words: [
        'amazon', 'flipkart', 'myntra', 'meesho', 'kapde', 'clothes', 'shirt', 'pant',
        'jeans', 'shoes', 'juta', 'chappal', 'bag', 'shopping', 'mall', 'market', 'gift',
        'watch', 'soap', 'shampoo', 'detergent', 'surf', 'toothpaste'
      ],
    },
    {
      category: 'Education',
      words: [
        'book', 'kitab', 'copy', 'pen', 'pencil', 'notebook', 'fees', 'fee', 'tuition',
        'coaching', 'course', 'school', 'college', 'exam', 'form', 'xerox', 'print'
      ],
    },
    {
      category: 'Entertainment',
      words: [
        'movie', 'cinema', 'pvr', 'inox', 'bookmyshow', 'game', 'outing', 'party', 'club'
      ],
    },
    {
      category: 'Travel',
      words: [
        'trip', 'flight', 'stay', 'yatra', 'tour', 'booking', 'oyo', 'irctc'
      ],
    },
    {
      category: 'Subscriptions',
      words: [
        'netflix', 'prime', 'hotstar', 'spotify', 'youtube', 'subscription', 'plan', 'membership'
      ],
    },
  ];

  const CHART_COLORS = [
    '#00A19B', '#F59E0B', '#EF4444', '#8B5CF6', '#3B82F6',
    '#10B981', '#EC4899', '#F97316', '#6366F1', '#64748B',
  ];

  /* ---------- State ---------- */
  let expenses = loadExpenses();
  let monthlyBudget = loadBudget();
  let editingId = null;
  let filterMonth = '';
  let searchQuery = '';
  let activeTab = 'expenses';

  let pieChart = null;
  let barChart = null;
  let scannedRows = [];
  let currentScanDataUrl = '';

  /* ---------- DOM References ---------- */
  const budgetDisplay = document.getElementById('budget-display');
  const budgetEditor = document.getElementById('budget-editor');
  const budgetInput = document.getElementById('budget-input');
  const budgetSetBtn = document.getElementById('budget-set-btn');
  const budgetCancelBtn = document.getElementById('budget-cancel-btn');
  const btnToggleBudget = document.getElementById('btn-toggle-budget');
  const spentDisplay = document.getElementById('spent-display');
  const remainingDisplay = document.getElementById('remaining-display');

  const progressFill = document.getElementById('progress-fill');
  const progressPct = document.getElementById('progress-pct');
  const progressHint = document.getElementById('progress-hint');

  const btnOpenAdd = document.getElementById('btn-open-add');
  const btnOpenScan = document.getElementById('btn-open-scan');
  const btnInstall = document.getElementById('btn-install');
  const btnSettings = document.getElementById('btn-settings');
  const btnReminders = document.getElementById('btn-reminders');
  const bellDot = document.getElementById('bell-dot');

  const tabBtns = document.querySelectorAll('.tab-btn');
  const panelExpenses = document.getElementById('panel-expenses');
  const panelAnalytics = document.getElementById('panel-analytics');
  const expenseCountBadge = document.getElementById('expense-count-badge');

  const filterInput = document.getElementById('filter-month');
  const filterClearBtn = document.getElementById('filter-clear');
  const searchInput = document.getElementById('search-input');
  const tableBody = document.getElementById('expense-tbody');
  const emptyState = document.getElementById('empty-state');

  const btnDownloadCSV = document.getElementById('btn-download-csv');
  const btnDownloadPDF = document.getElementById('btn-download-pdf');

  const insightTopCat = document.getElementById('insight-top-cat');
  const insightTxnCount = document.getElementById('insight-txn-count');
  const insightAvg = document.getElementById('insight-avg');

  /* Expense Modal */
  const expenseModal = document.getElementById('expense-modal');
  const formTitle = document.getElementById('form-title');
  const expenseForm = document.getElementById('expense-form');
  const inputAmount = document.getElementById('input-amount');
  const inputCategory = document.getElementById('input-category');
  const inputNote = document.getElementById('input-note');
  const inputDate = document.getElementById('input-date');
  const btnSubmit = document.getElementById('btn-submit');
  const btnCancel = document.getElementById('btn-cancel');
  const btnCloseExpenseModal = document.getElementById('btn-close-expense-modal');

  /* Scan Modal */
  const scanModal = document.getElementById('scan-modal');
  const btnCloseScanModal = document.getElementById('btn-close-scan-modal');
  const scanCameraInput = document.getElementById('scan-camera-input');
  const scanFileInput = document.getElementById('scan-file-input');
  const scanDropzone = document.getElementById('scan-dropzone');
  const btnTakePhoto = document.getElementById('btn-take-photo');
  const btnUploadPhoto = document.getElementById('btn-upload-photo');
  const scanModeHint = document.getElementById('scan-mode-hint');

  const scanStepCapture = document.getElementById('scan-step-capture');
  const scanStepLoading = document.getElementById('scan-step-loading');
  const scanStepReview = document.getElementById('scan-step-review');
  const scanLoadingText = document.getElementById('scan-loading-text');
  const scanLoadingSub = document.getElementById('scan-loading-sub');
  const scanProgressFill = document.getElementById('scan-progress-fill');

  const scanPreviewImg = document.getElementById('scan-preview-img');
  const btnRetakePhoto = document.getElementById('btn-retake-photo');
  const reviewBudgetCheck = document.getElementById('review-budget-check');
  const reviewBudgetAmount = document.getElementById('review-budget-amount');
  const reviewStatusMsg = document.getElementById('review-status-msg');
  const reviewList = document.getElementById('review-list');
  const btnAddReviewRow = document.getElementById('btn-add-review-row');
  const rawOcrDetails = document.getElementById('raw-ocr-details');
  const rawOcrText = document.getElementById('raw-ocr-text');
  const reviewSelectedCount = document.getElementById('review-selected-count');
  const reviewSelectedTotal = document.getElementById('review-selected-total');
  const btnCancelReview = document.getElementById('btn-cancel-review');
  const btnConfirmScan = document.getElementById('btn-confirm-scan');

  /* Settings Modal */
  const settingsModal = document.getElementById('settings-modal');
  const btnCloseSettingsModal = document.getElementById('btn-close-settings-modal');
  const inputGeminiKey = document.getElementById('input-gemini-key');
  const btnSaveGeminiKey = document.getElementById('btn-save-gemini-key');
  const btnClearGeminiKey = document.getElementById('btn-clear-gemini-key');

  /* Reminders & Widget Modal + Promo Card */
  const remindersModal = document.getElementById('reminders-modal');
  const btnCloseRemindersModal = document.getElementById('btn-close-reminders-modal');
  const toggleReminders = document.getElementById('toggle-reminders');
  const reminderPermStatus = document.getElementById('reminder-perm-status');
  const btnEnableOsNotif = document.getElementById('btn-enable-os-notif');
  const btnTestNightly = document.getElementById('btn-test-nightly');
  const btnTest6hr = document.getElementById('btn-test-6hr');
  const btnInstallFromModal = document.getElementById('btn-install-from-modal');
  const toggleWidgetPin = document.getElementById('toggle-widget-pin');
  const btnPinWidget = document.getElementById('btn-pin-widget');
  const widgetStatusText = document.getElementById('widget-status-text');
  const widgetModeDesc = document.getElementById('widget-mode-desc');

  const promoCard = document.getElementById('promo-reminder-card');
  const promoBadge = document.getElementById('promo-badge');
  const promoTitle = document.getElementById('promo-title');
  const promoDesc = document.getElementById('promo-desc');
  const promoStats = document.getElementById('promo-stats');
  const promoTodaySpent = document.getElementById('promo-today-spent');
  const promoMonthLeft = document.getElementById('promo-month-left');
  const promoClose = document.getElementById('promo-close');
  const promoBtnAdd = document.getElementById('promo-btn-add');
  const promoBtnScan = document.getElementById('promo-btn-scan');

  const toast = document.getElementById('toast');

  /* ---------- Init ---------- */
  function init() {
    populateCategories();
    setDefaultDate();
    renderBudget();
    renderExpenses();
    bindEvents();
    initPWAInstall();
    updateScanModeHint();
    initReminderEngine();
    initNativeBridge();
    handleUrlAction();

    // If user has never set a budget yet, gently show the inline budget input once
    if (monthlyBudget <= 0) {
      budgetEditor.classList.add('open');
    }
  }

  function populateCategories() {
    CATEGORIES.forEach((cat) => {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = cat;
      inputCategory.appendChild(opt);
    });
  }

  function setDefaultDate() {
    inputDate.value = getTodayISO();
  }

  function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  /* ---------- Events ---------- */
  function bindEvents() {
    // Budget inline editor
    btnToggleBudget.addEventListener('click', () => {
      const isOpen = budgetEditor.classList.toggle('open');
      if (isOpen) {
        budgetInput.value = monthlyBudget > 0 ? monthlyBudget : '';
        budgetInput.focus();
      }
    });
    budgetCancelBtn.addEventListener('click', () => budgetEditor.classList.remove('open'));
    budgetSetBtn.addEventListener('click', handleSetBudget);
    budgetInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleSetBudget();
    });

    // Quick Actions
    btnOpenAdd.addEventListener('click', openAddExpenseModal);
    btnOpenScan.addEventListener('click', openScanModal);

    // Tabs
    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Filters & Exports
    filterInput.addEventListener('input', handleFilterChange);
    filterClearBtn.addEventListener('click', clearFilter);
    searchInput.addEventListener('input', handleSearchChange);
    btnDownloadCSV.addEventListener('click', handleDownloadCSV);
    btnDownloadPDF.addEventListener('click', handleDownloadPDF);

    // Expense Modal
    expenseForm.addEventListener('submit', handleFormSubmit);
    btnCancel.addEventListener('click', closeExpenseModal);
    btnCloseExpenseModal.addEventListener('click', closeExpenseModal);
    expenseModal.addEventListener('click', (e) => {
      if (e.target === expenseModal) closeExpenseModal();
    });

    // Scan Modal
    btnCloseScanModal.addEventListener('click', closeScanModal);
    btnCancelReview.addEventListener('click', closeScanModal);
    scanModal.addEventListener('click', (e) => {
      if (e.target === scanModal) closeScanModal();
    });
    btnTakePhoto.addEventListener('click', () => scanCameraInput.click());
    btnUploadPhoto.addEventListener('click', () => scanFileInput.click());
    btnRetakePhoto.addEventListener('click', () => showScanStep('capture'));
    scanCameraInput.addEventListener('change', (e) => handleSelectedFile(e.target.files[0]));
    scanFileInput.addEventListener('change', (e) => handleSelectedFile(e.target.files[0]));

    // Drag & drop inside scan modal
    scanDropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      scanDropzone.classList.add('dragover');
    });
    scanDropzone.addEventListener('dragleave', () => scanDropzone.classList.remove('dragover'));
    scanDropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      scanDropzone.classList.remove('dragover');
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleSelectedFile(e.dataTransfer.files[0]);
      }
    });

    // Paste image shortcut when scan modal is open
    document.addEventListener('paste', (e) => {
      if (scanModal.hidden) return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) handleSelectedFile(file);
          break;
        }
      }
    });

    btnAddReviewRow.addEventListener('click', () => {
      scannedRows.push({
        checked: true,
        note: '',
        amount: '',
        category: 'Other',
        date: getTodayISO(),
      });
      renderReviewRows();
      const inputs = reviewList.querySelectorAll('.rv-note');
      if (inputs.length) inputs[inputs.length - 1].focus();
    });

    reviewBudgetAmount.addEventListener('input', () => {
      if (parseFloat(reviewBudgetAmount.value) > 0) {
        reviewBudgetCheck.checked = true;
      }
    });

    btnConfirmScan.addEventListener('click', handleConfirmScannedEntries);

    // Click image preview to expand/collapse inline (works cleanly in PWA standalone mode too)
    scanPreviewImg.addEventListener('click', () => {
      scanPreviewImg.classList.toggle('expanded');
    });

    // Settings Modal
    btnSettings.addEventListener('click', openSettingsModal);
    btnCloseSettingsModal.addEventListener('click', closeSettingsModal);
    settingsModal.addEventListener('click', (e) => {
      if (e.target === settingsModal) closeSettingsModal();
    });
    btnSaveGeminiKey.addEventListener('click', () => {
      const key = inputGeminiKey.value.trim();
      if (key) {
        localStorage.setItem(GEMINI_KEY, key);
        showToast('AI Vision key saved locally');
      } else {
        localStorage.removeItem(GEMINI_KEY);
        showToast('Using free built-in OCR');
      }
      updateScanModeHint();
      closeSettingsModal();
    });
    btnClearGeminiKey.addEventListener('click', () => {
      localStorage.removeItem(GEMINI_KEY);
      inputGeminiKey.value = '';
      updateScanModeHint();
      showToast('AI key removed');
      closeSettingsModal();
    });

    // Escape closes active modal
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (!expenseModal.hidden) closeExpenseModal();
      if (!scanModal.hidden) closeScanModal();
      if (!settingsModal.hidden) closeSettingsModal();
      if (!remindersModal.hidden) closeRemindersModal();
    });

    // Reminders & Widget Modal + Promo Card
    btnReminders.addEventListener('click', openRemindersModal);
    btnCloseRemindersModal.addEventListener('click', closeRemindersModal);
    remindersModal.addEventListener('click', (e) => {
      if (e.target === remindersModal) closeRemindersModal();
    });
    toggleReminders.addEventListener('change', handleToggleReminders);
    toggleWidgetPin.addEventListener('change', handleToggleWidgetPin);
    btnPinWidget.addEventListener('click', handlePinWidgetClick);
    btnEnableOsNotif.addEventListener('click', requestNotificationPermission);
    btnTestNightly.addEventListener('click', () => {
      closeRemindersModal();
      triggerReminder('nightly', true);
    });
    btnTest6hr.addEventListener('click', () => {
      closeRemindersModal();
      triggerReminder('interval', true);
    });
    btnInstallFromModal.addEventListener('click', triggerPWAInstall);

    promoClose.addEventListener('click', () => { promoCard.hidden = true; });
    promoBtnAdd.addEventListener('click', () => {
      promoCard.hidden = true;
      openAddExpenseModal();
    });
    promoBtnScan.addEventListener('click', () => {
      promoCard.hidden = true;
      openScanModal();
    });

    // Listen to Service Worker action messages when clicking notification buttons
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data && event.data.type === 'NOTIFICATION_ACTION') {
          runQuickAction(event.data.action);
        }
      });
    }
  }

  /* ---------- Tabs ---------- */
  function switchTab(tab) {
    activeTab = tab;
    tabBtns.forEach((btn) => {
      const isMatch = btn.dataset.tab === tab;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-selected', String(isMatch));
    });

    panelExpenses.hidden = tab !== 'expenses';
    panelExpenses.classList.toggle('active', tab === 'expenses');
    panelAnalytics.hidden = tab !== 'analytics';
    panelAnalytics.classList.toggle('active', tab === 'analytics');

    if (tab === 'analytics') {
      renderCharts();
    }
  }

  /* ---------- Budget ---------- */
  function handleSetBudget() {
    const val = parseFloat(budgetInput.value);
    if (isNaN(val) || val < 0) {
      showToast('Please enter a valid budget amount', true);
      return;
    }
    monthlyBudget = val;
    saveBudget();
    renderBudget();
    budgetInput.value = '';
    budgetEditor.classList.remove('open');
    showToast('Budget updated');
  }

  function renderBudget() {
    budgetDisplay.textContent = formatCurrency(monthlyBudget);
    updateSummary();
  }

  function getTargetMonth() {
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    return filterMonth || currentMonth;
  }

  function updateSummary() {
    const targetMonth = getTargetMonth();
    const monthExpenses = expenses.filter((e) => e.date.slice(0, 7) === targetMonth);
    const spent = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
    const remaining = monthlyBudget - spent;

    spentDisplay.textContent = formatCurrency(spent);
    remainingDisplay.textContent = formatCurrency(remaining);
    remainingDisplay.classList.toggle('negative', remaining < 0);

    updateProgressBar(spent);
    updateInsights(monthExpenses, spent);
    syncWidgetData(spent, remaining, monthExpenses.length);
  }

  function updateProgressBar(spent) {
    if (monthlyBudget <= 0) {
      progressFill.style.width = '0%';
      progressPct.textContent = '0%';
      progressHint.textContent = 'Tap Edit above to set budget';
      progressFill.className = 'progress-bar__fill';
      return;
    }

    const rawPct = (spent / monthlyBudget) * 100;
    const pct = Math.min(rawPct, 100);
    progressFill.style.width = pct + '%';
    progressPct.textContent = Math.round(rawPct) + '%';

    if (spent > monthlyBudget) {
      progressFill.className = 'progress-bar__fill over';
      progressHint.textContent = `Over by ${formatCurrency(spent - monthlyBudget)}`;
    } else if (pct >= 80) {
      progressFill.className = 'progress-bar__fill warning';
      progressHint.textContent = 'Approaching limit';
    } else {
      progressFill.className = 'progress-bar__fill';
      progressHint.textContent = 'of budget used';
    }
  }

  /* ---------- Expense Modal & CRUD ---------- */
  function openAddExpenseModal() {
    editingId = null;
    formTitle.textContent = 'Add Expense';
    btnSubmit.textContent = 'Add Expense';
    resetForm();
    expenseModal.hidden = false;
    setTimeout(() => inputAmount.focus(), 40);
  }

  function closeExpenseModal() {
    expenseModal.hidden = true;
    editingId = null;
    resetForm();
  }

  function handleFormSubmit(e) {
    e.preventDefault();

    const amount = parseFloat(inputAmount.value);
    const category = inputCategory.value;
    const note = inputNote.value.trim();
    const date = inputDate.value;

    if (isNaN(amount) || amount <= 0) {
      showToast('Enter a valid amount', true);
      inputAmount.focus();
      return;
    }
    if (!category) {
      showToast('Select a category', true);
      inputCategory.focus();
      return;
    }
    if (!date) {
      showToast('Pick a date', true);
      inputDate.focus();
      return;
    }

    if (editingId) {
      const idx = expenses.findIndex((ex) => ex.id === editingId);
      if (idx !== -1) {
        expenses[idx] = { ...expenses[idx], amount, category, note, date };
      }
      showToast('Expense updated');
    } else {
      expenses.push({
        id: generateId(),
        amount,
        category,
        note,
        date,
      });
      showToast('Expense added');
    }

    saveExpenses();
    closeExpenseModal();
    renderExpenses();
  }

  function resetForm() {
    inputAmount.value = '';
    inputCategory.value = '';
    inputNote.value = '';
    setDefaultDate();
  }

  function startEdit(id) {
    const ex = expenses.find((e) => e.id === id);
    if (!ex) return;

    editingId = id;
    formTitle.textContent = 'Edit Expense';
    btnSubmit.textContent = 'Save Changes';
    inputAmount.value = ex.amount;
    inputCategory.value = ex.category;
    inputNote.value = ex.note;
    inputDate.value = ex.date;

    expenseModal.hidden = false;
    setTimeout(() => inputAmount.focus(), 40);
  }

  function deleteExpense(id) {
    expenses = expenses.filter((e) => e.id !== id);
    saveExpenses();
    renderExpenses();
    showToast('Expense deleted');
  }

  /* ---------- Filter & Search ---------- */
  function handleFilterChange() {
    filterMonth = filterInput.value;
    renderExpenses();
  }

  function clearFilter() {
    filterMonth = '';
    filterInput.value = '';
    renderExpenses();
  }

  function handleSearchChange() {
    searchQuery = searchInput.value.trim().toLowerCase();
    renderExpenses();
  }

  /* ---------- Render Expenses ---------- */
  function renderExpenses() {
    let list = [...expenses].sort((a, b) => b.date.localeCompare(a.date));

    if (filterMonth) {
      list = list.filter((e) => e.date.slice(0, 7) === filterMonth);
    }

    if (searchQuery) {
      list = list.filter((e) =>
        e.category.toLowerCase().includes(searchQuery) ||
        (e.note && e.note.toLowerCase().includes(searchQuery))
      );
    }

    expenseCountBadge.textContent = list.length;
    tableBody.innerHTML = '';

    if (list.length === 0) {
      emptyState.style.display = 'block';
    } else {
      emptyState.style.display = 'none';
      list.forEach((ex) => {
        const tr = document.createElement('tr');
        const safeNote = escapeHTML(ex.note) || escapeHTML(ex.category);
        const safeCat = escapeHTML(ex.category);
        tr.innerHTML = `
          <td>${formatDate(ex.date)}<span class="mobile-cat-pill">${safeCat}</span></td>
          <td class="td-category"><span class="category-badge">${safeCat}</span></td>
          <td>${safeNote}</td>
          <td class="td-amount">${formatCurrency(ex.amount)}</td>
          <td class="td-actions">
            <button type="button" class="btn-edit" data-id="${ex.id}" aria-label="Edit expense">Edit</button>
            <button type="button" class="btn-delete" data-id="${ex.id}" aria-label="Delete expense">Delete</button>
          </td>
        `;
        tableBody.appendChild(tr);
      });

      tableBody.querySelectorAll('.btn-edit').forEach((btn) => {
        btn.addEventListener('click', () => startEdit(btn.dataset.id));
      });
      tableBody.querySelectorAll('.btn-delete').forEach((btn) => {
        btn.addEventListener('click', () => deleteExpense(btn.dataset.id));
      });
    }

    updateSummary();
    if (activeTab === 'analytics') {
      renderCharts();
    }
  }

  /* ===================================================
     Paper Hisab Camera / Photo Scanner + Review & Edit
     =================================================== */
  function openScanModal() {
    showScanStep('capture');
    scanCameraInput.value = '';
    scanFileInput.value = '';
    scanPreviewImg.classList.remove('expanded');
    updateScanModeHint();
    scanModal.hidden = false;
  }

  function closeScanModal() {
    scanModal.hidden = true;
    scannedRows = [];
    currentScanDataUrl = '';
    scanPreviewImg.classList.remove('expanded');
  }

  function showScanStep(step) {
    scanStepCapture.hidden = step !== 'capture';
    scanStepLoading.hidden = step !== 'loading';
    scanStepReview.hidden = step !== 'review';
  }

  function updateScanModeHint() {
    const hasGemini = Boolean(localStorage.getItem(GEMINI_KEY));
    if (hasGemini) {
      scanModeHint.textContent = 'AI Vision enabled (handwriting + Hindi/Hinglish ready).';
    } else {
      scanModeHint.textContent = 'Free Built-in OCR active. Tap the gear icon above for optional AI handwriting mode.';
    }
  }

  async function handleSelectedFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      showToast('Please select a valid photo', true);
      return;
    }

    showScanStep('loading');
    setScanProgress(10, 'Preparing photo...', 'Enhancing clarity for reading');

    try {
      const originalDataUrl = await readFileAsDataURL(file);
      currentScanDataUrl = originalDataUrl;
      scanPreviewImg.src = originalDataUrl;

      const geminiKey = localStorage.getItem(GEMINI_KEY);
      let result = null;

      if (geminiKey) {
        setScanProgress(35, 'Reading paper hisab with AI...', 'Extracting items, amounts & categories');
        try {
          result = await scanWithGeminiVision(originalDataUrl, geminiKey);
        } catch (err) {
          console.warn('Gemini Vision fallback to Tesseract:', err);
          showToast('AI Vision failed, switching to offline OCR', true);
        }
      }

      if (!result) {
        setScanProgress(25, 'Scanning photo...', 'Loading OCR reader');
        result = await scanWithTesseract(originalDataUrl);
      }

      presentReviewResults(result);
    } catch (err) {
      console.error('Scan error:', err);
      presentReviewResults({
        budget: null,
        rawText: '',
        entries: [],
        errorMsg: 'Could not read the photo clearly. You can add rows below while viewing your photo.',
      });
    }
  }

  function setScanProgress(pct, title, sub) {
    scanProgressFill.style.width = `${Math.max(5, Math.min(100, pct))}%`;
    if (title) scanLoadingText.textContent = title;
    if (sub) scanLoadingSub.textContent = sub;
  }

  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Failed to read image'));
      reader.readAsDataURL(file);
    });
  }

  function loadImageElement(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Invalid image'));
      img.src = src;
    });
  }

  async function preprocessImageForOCR(dataUrl) {
    const img = await loadImageElement(dataUrl);
    const maxDim = 1600;
    const minDim = 900;
    let w = img.naturalWidth || img.width;
    let h = img.naturalHeight || img.height;

    if (Math.max(w, h) > maxDim) {
      const scale = maxDim / Math.max(w, h);
      w = Math.round(w * scale);
      h = Math.round(h * scale);
    } else if (Math.max(w, h) < minDim) {
      const scale = Math.min(2, minDim / Math.max(w, h));
      w = Math.round(w * scale);
      h = Math.round(h * scale);
    }

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);

    // Grayscale + contrast boost for crisp paper text
    const imageData = ctx.getImageData(0, 0, w, h);
    const data = imageData.data;
    const contrast = 1.45;
    for (let i = 0; i < data.length; i += 4) {
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      const boosted = Math.max(0, Math.min(255, ((gray - 128) * contrast) + 132));
      data[i] = boosted;
      data[i + 1] = boosted;
      data[i + 2] = boosted;
    }
    ctx.putImageData(imageData, 0, 0);
    return canvas;
  }

  async function compressForVisionAPI(dataUrl) {
    const img = await loadImageElement(dataUrl);
    const maxDim = 1280;
    let w = img.naturalWidth || img.width;
    let h = img.naturalHeight || img.height;
    if (Math.max(w, h) > maxDim) {
      const scale = maxDim / Math.max(w, h);
      w = Math.round(w * scale);
      h = Math.round(h * scale);
    }
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d').drawImage(img, 0, 0, w, h);
    const jpegUrl = canvas.toDataURL('image/jpeg', 0.85);
    return jpegUrl.split(',')[1];
  }

  async function scanWithGeminiVision(dataUrl, apiKey) {
    const base64Data = await compressForVisionAPI(dataUrl);
    const today = getTodayISO();
    const prompt = `You are reading a photo of a paper hisab (handwritten or printed expense list/receipt, possibly in English, Hindi, or Hinglish).
Extract all expense items and, if explicitly written, a monthly budget.
Ignore "Total", "Grand Total", "Subtotal", or "Balance" summary lines.
Respond ONLY with valid JSON matching this schema:
{
  "budget": number or null,
  "date": "YYYY-MM-DD" or null,
  "entries": [
    { "note": "short clean item name", "amount": number, "category": "one of: ${CATEGORIES.join(', ')}" }
  ]
}
If a date isn't clearly visible on the paper, set "date" to null (today is ${today}).`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: prompt },
            { inline_data: { mime_type: 'image/jpeg', data: base64Data } },
          ],
        }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.1 },
      }),
    });

    if (!res.ok) {
      throw new Error(`API error ${res.status}`);
    }

    const json = await res.json();
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(text.replace(/```json|```/gi, '').trim());
    const fallbackDate = isValidISODate(parsed.date) ? parsed.date : getTodayISO();

    const entries = Array.isArray(parsed.entries)
      ? parsed.entries
          .filter((item) => Number(item.amount) > 0)
          .map((item) => ({
            checked: true,
            note: String(item.note || '').trim() || 'Scanned item',
            amount: Number(item.amount),
            category: CATEGORIES.includes(item.category) ? item.category : guessCategory(item.note || ''),
            date: fallbackDate,
          }))
      : [];

    return {
      budget: Number(parsed.budget) > 0 ? Number(parsed.budget) : null,
      rawText: text,
      entries,
    };
  }

  async function scanWithTesseract(dataUrl) {
    if (typeof Tesseract === 'undefined') {
      throw new Error('OCR engine not loaded yet. Check internet connection or try again.');
    }

    const canvas = await preprocessImageForOCR(dataUrl);
    const { data } = await Tesseract.recognize(canvas, 'eng', {
      logger: (m) => {
        if (m.status === 'recognizing text' && typeof m.progress === 'number') {
          const pct = 30 + Math.round(m.progress * 65);
          setScanProgress(pct, `Reading paper hisab... ${Math.round(m.progress * 100)}%`, 'Detecting items and prices');
        }
      },
    });

    const rawText = (data && data.text) ? data.text : '';
    const parsed = parseHisabText(rawText);
    return {
      budget: parsed.budget,
      rawText,
      entries: parsed.entries,
    };
  }

  /* Smart Indian / Hinglish Paper Hisab Parser */
  function parseHisabText(rawText) {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    let detectedBudget = null;
    let detectedDate = getTodayISO();
    const entries = [];

    // Try finding a bill date like 05/12/2026 or 5-12-26
    for (const line of lines) {
      const dateMatch = line.match(/\b(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})\b/);
      if (dateMatch) {
        const dd = Number(dateMatch[1]);
        const mm = Number(dateMatch[2]);
        let yyyy = Number(dateMatch[3]);
        if (yyyy < 100) yyyy += 2000;
        if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31 && yyyy >= 2020 && yyyy <= 2035) {
          detectedDate = `${yyyy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
          break;
        }
      }
    }

    const skipSummaryRegex = /^(total|grand\s*total|sub\s*total|subtotal|kul|sum|balance|remaining|baki|date|sr\.?\s*no|item|particulars|amount|qty|hisab|cash|upi)\b/i;

    for (let rawLine of lines) {
      // Clean common OCR punctuation & digit-O noise
      let line = rawLine
        .replace(/[|_~`]+/g, ' ')
        .replace(/^\s*\d{1,2}\s*[\)\.\-:]\s*/, '') // remove leading list numbers like "1. " or "2) "
        .replace(/(\d)[oO]/g, '$10')
        .replace(/\s+/g, ' ')
        .trim();

      if (!line || line.length < 2) continue;

      // Skip standalone date or phone-like numbers
      if (/^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}$/.test(line)) continue;
      if (skipSummaryRegex.test(line)) continue;

      // Detect budget line (e.g., "Budget 25000" or "Monthly Budget: 30,000")
      if (/\bbudget\b/i.test(line)) {
        const bAmt = extractLastAmount(line);
        if (bAmt && bAmt > 0) {
          detectedBudget = bAmt;
          continue;
        }
      }

      // Match patterns:
      // Pattern 1: "Item Name ... 120" / "Item Name - Rs. 120/-" / "Item 2kg = 80.50"
      const trailingMatch = line.match(/^(.+?)\s*[:=\-–—]?\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d{1,2})?)\s*(?:\/-|\u20B9|rs\.?)?$/i);
      // Pattern 2: "₹120 Item Name" / "120 - Sabzi"
      const leadingMatch = line.match(/^(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d{1,2})?)\s*(?:\/-)?\s*[:=\-–—]?\s+([a-zA-Z\u0900-\u097F].+)$/i);

      let note = '';
      let amount = NaN;

      if (trailingMatch && /[a-zA-Z\u0900-\u097F]/.test(trailingMatch[1])) {
        note = cleanItemNote(trailingMatch[1]);
        amount = parseFloat(trailingMatch[2].replace(/,/g, ''));
      } else if (leadingMatch) {
        amount = parseFloat(leadingMatch[1].replace(/,/g, ''));
        note = cleanItemNote(leadingMatch[2]);
      }

      if (!isNaN(amount) && amount > 0 && amount < 10000000 && note.length >= 2) {
        if (skipSummaryRegex.test(note)) continue;
        entries.push({
          checked: true,
          note,
          amount,
          category: guessCategory(note),
          date: detectedDate,
        });
      }
    }

    return { budget: detectedBudget, entries };
  }

  function extractLastAmount(str) {
    const matches = str.match(/[\d,]+(?:\.\d{1,2})?/g);
    if (!matches || !matches.length) return null;
    const num = parseFloat(matches[matches.length - 1].replace(/,/g, ''));
    return isNaN(num) ? null : num;
  }

  function cleanItemNote(str) {
    return str
      .replace(/[:=\-–—]+$/g, '')
      .replace(/^[:=\-–—]+/g, '')
      .replace(/\s+(?:rs\.?|inr|₹)$/i, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function guessCategory(note) {
    const lower = (note || '').toLowerCase();
    for (const group of CATEGORY_KEYWORDS) {
      for (const word of group.words) {
        if (lower.includes(word)) {
          return group.category;
        }
      }
    }
    return 'Other';
  }

  function isValidISODate(val) {
    return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val);
  }

  /* ---------- Review & Edit UI ---------- */
  function presentReviewResults(result) {
    scannedRows = (result.entries || []).map((item) => ({ ...item }));

    if (result.budget && result.budget > 0) {
      reviewBudgetCheck.checked = true;
      reviewBudgetAmount.value = result.budget;
    } else {
      reviewBudgetCheck.checked = false;
      reviewBudgetAmount.value = '';
    }

    if (result.rawText) {
      rawOcrText.textContent = result.rawText.trim();
      rawOcrDetails.hidden = false;
    } else {
      rawOcrText.textContent = '';
      rawOcrDetails.hidden = true;
    }

    if (scannedRows.length === 0) {
      reviewStatusMsg.textContent =
        result.errorMsg || 'No entries detected automatically. Add or edit rows below while checking your photo.';
      scannedRows.push({
        checked: true,
        note: '',
        amount: '',
        category: 'Other',
        date: getTodayISO(),
      });
    } else {
      reviewStatusMsg.textContent = `${scannedRows.length} entries read from paper. Review or edit anything before saving.`;
    }

    renderReviewRows();
    showScanStep('review');
  }

  function renderReviewRows() {
    reviewList.innerHTML = '';

    scannedRows.forEach((row, index) => {
      const div = document.createElement('div');
      div.className = 'review-row' + (row.checked ? '' : ' unchecked');

      const categoryOptions = CATEGORIES.map(
        (cat) => `<option value="${escapeHTML(cat)}"${cat === row.category ? ' selected' : ''}>${escapeHTML(cat)}</option>`
      ).join('');

      div.innerHTML = `
        <input type="checkbox" class="rv-check" ${row.checked ? 'checked' : ''} aria-label="Include entry" />
        <input type="text" class="rv-note" value="${escapeHTML(row.note)}" placeholder="Item / note" aria-label="Entry note" />
        <input type="number" class="rv-amount" min="0.01" step="0.01" value="${row.amount === '' ? '' : row.amount}" placeholder="Amount" aria-label="Entry amount" />
        <select class="rv-cat" aria-label="Entry category">${categoryOptions}</select>
        <input type="date" class="rv-date" value="${escapeHTML(row.date || getTodayISO())}" aria-label="Entry date" />
        <button type="button" class="review-row__remove" title="Remove row" aria-label="Remove row">&times;</button>
      `;

      const chk = div.querySelector('.rv-check');
      const noteEl = div.querySelector('.rv-note');
      const amtEl = div.querySelector('.rv-amount');
      const catEl = div.querySelector('.rv-cat');
      const dateEl = div.querySelector('.rv-date');
      const delBtn = div.querySelector('.review-row__remove');

      chk.addEventListener('change', () => {
        scannedRows[index].checked = chk.checked;
        div.classList.toggle('unchecked', !chk.checked);
        updateReviewTotals();
      });

      noteEl.addEventListener('input', () => {
        scannedRows[index].note = noteEl.value;
      });

      amtEl.addEventListener('input', () => {
        scannedRows[index].amount = parseFloat(amtEl.value) || '';
        updateReviewTotals();
      });

      catEl.addEventListener('change', () => {
        scannedRows[index].category = catEl.value;
      });

      dateEl.addEventListener('change', () => {
        scannedRows[index].date = dateEl.value;
      });

      delBtn.addEventListener('click', () => {
        scannedRows.splice(index, 1);
        renderReviewRows();
      });

      reviewList.appendChild(div);
    });

    updateReviewTotals();
  }

  function updateReviewTotals() {
    let count = 0;
    let sum = 0;
    scannedRows.forEach((r) => {
      const amt = parseFloat(r.amount);
      if (r.checked && !isNaN(amt) && amt > 0) {
        count += 1;
        sum += amt;
      }
    });
    reviewSelectedCount.textContent = count;
    reviewSelectedTotal.textContent = formatCurrency(sum);
  }

  function handleConfirmScannedEntries() {
    const validEntries = scannedRows.filter((r) => {
      const amt = parseFloat(r.amount);
      return r.checked && !isNaN(amt) && amt > 0;
    });

    const updateBudgetChecked = reviewBudgetCheck.checked;
    const newBudgetVal = parseFloat(reviewBudgetAmount.value);
    const hasValidBudget = updateBudgetChecked && !isNaN(newBudgetVal) && newBudgetVal >= 0;

    if (validEntries.length === 0 && !hasValidBudget) {
      showToast('Enter at least one valid amount or budget', true);
      return;
    }

    if (hasValidBudget) {
      monthlyBudget = newBudgetVal;
      saveBudget();
    }

    validEntries.forEach((item) => {
      expenses.push({
        id: generateId(),
        amount: parseFloat(item.amount),
        category: CATEGORIES.includes(item.category) ? item.category : 'Other',
        note: (item.note || '').trim(),
        date: isValidISODate(item.date) ? item.date : getTodayISO(),
      });
    });

    saveExpenses();
    renderBudget();
    renderExpenses();
    switchTab('expenses');
    closeScanModal();

    if (hasValidBudget && validEntries.length > 0) {
      showToast(`Budget updated & ${validEntries.length} entries saved`);
    } else if (hasValidBudget) {
      showToast('Monthly budget updated');
    } else {
      showToast(`${validEntries.length} ${validEntries.length === 1 ? 'entry' : 'entries'} added from paper hisab`);
    }
  }

  /* ---------- Settings Modal ---------- */
  function openSettingsModal() {
    inputGeminiKey.value = localStorage.getItem(GEMINI_KEY) || '';
    settingsModal.hidden = false;
  }

  function closeSettingsModal() {
    settingsModal.hidden = true;
  }

  /* ---------- PWA Install ---------- */
  let deferredPrompt = null;

  function initPWAInstall() {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      btnInstall.style.display = 'inline-flex';
      btnInstallFromModal.style.display = 'block';
    });

    btnInstall.addEventListener('click', triggerPWAInstall);

    window.addEventListener('appinstalled', () => {
      btnInstall.style.display = 'none';
      btnInstallFromModal.style.display = 'none';
      deferredPrompt = null;
    });
  }

  async function triggerPWAInstall() {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      showToast('MoneyNote installed! Long-press icon for shortcuts.');
    }
    deferredPrompt = null;
    btnInstall.style.display = 'none';
    btnInstallFromModal.style.display = 'none';
  }

  /* ===================================================
     Reminders (10 PM Daily Pop-up Card + 6-Hr Alerts) & Widget Sync
     =================================================== */
  function loadReminderPrefs() {
    try {
      const saved = JSON.parse(localStorage.getItem(REMINDER_PREF_KEY));
      if (saved && typeof saved === 'object') {
        return {
          enabled: saved.enabled !== false,
          lastNightlyDate: saved.lastNightlyDate || '',
          lastIntervalAt: Number(saved.lastIntervalAt) || Date.now(),
        };
      }
    } catch { /* ignore */ }
    return { enabled: true, lastNightlyDate: '', lastIntervalAt: Date.now() };
  }

  function saveReminderPrefs(prefs) {
    localStorage.setItem(REMINDER_PREF_KEY, JSON.stringify(prefs));
  }

  function initReminderEngine() {
    const prefs = loadReminderPrefs();
    // Ensure initial timestamp is persisted so 6-hr timer starts cleanly
    if (!localStorage.getItem(REMINDER_PREF_KEY)) {
      saveReminderPrefs(prefs);
    }
    updateReminderUIState();
    checkDueReminders();
    setInterval(checkDueReminders, 30000);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) checkDueReminders();
    });
    registerPeriodicSync();
  }

  function openRemindersModal() {
    updateReminderUIState();
    remindersModal.hidden = false;
  }

  function closeRemindersModal() {
    remindersModal.hidden = true;
  }

  function updateReminderUIState() {
    const prefs = loadReminderPrefs();
    toggleReminders.checked = prefs.enabled;
    bellDot.hidden = !prefs.enabled;

    const native = getNativeBridge();
    if (native) {
      native.getCapabilities().then((caps) => {
        if (caps.notificationsGranted) {
          reminderPermStatus.textContent = 'Android system alerts: Active (10 PM + 6h exact alarms)';
          btnEnableOsNotif.style.display = 'none';
        } else {
          reminderPermStatus.textContent = 'Allow Android notification permission for 10 PM & 6h alerts';
          btnEnableOsNotif.style.display = 'inline-block';
        }
        toggleWidgetPin.checked = caps.widgetVisible !== false;
        const count = Number(caps.activeWidgetCount) || 0;
        widgetStatusText.textContent = count > 0
          ? `${count} resizable widget${count > 1 ? 's' : ''} active on your Home Screen.`
          : 'Tap below to pin the resizable MoneyNote widget directly to your Home Screen.';
        btnPinWidget.style.display = 'block';
        btnPinWidget.textContent = count > 0 ? 'Add Another Widget to Home Screen' : 'Add Widget to Home Screen';
      }).catch(() => {});
      return;
    }

    // Browser / Chrome PWA fallback
    toggleWidgetPin.checked = localStorage.getItem('budgetPlanner_widgetVisible') !== 'false';
    widgetModeDesc.textContent = 'Resizable Android Home Screen Widget requires installing the MoneyNote APK build.';
    widgetStatusText.textContent =
      'Chrome "Add to Home screen" supports long-press icon shortcuts (Add / Scan). For a resizable Android Home Screen widget + exact closed-app 10 PM alarms, build & install the Android APK included in this project.';
    btnPinWidget.style.display = 'none';

    if (!('Notification' in window)) {
      reminderPermStatus.textContent = 'Browser notifications unavailable (in-app cards active)';
      btnEnableOsNotif.style.display = 'none';
      return;
    }

    const perm = Notification.permission;
    if (perm === 'granted') {
      reminderPermStatus.textContent = 'Browser alerts: Allowed (best-effort while PWA active)';
      btnEnableOsNotif.style.display = 'none';
    } else if (perm === 'denied') {
      reminderPermStatus.textContent = 'Browser alerts blocked (in-app pop-up cards active)';
      btnEnableOsNotif.style.display = 'none';
    } else {
      reminderPermStatus.textContent = 'Allow browser alerts for lockscreen cards';
      btnEnableOsNotif.style.display = 'inline-block';
    }
  }

  async function handleToggleReminders() {
    const prefs = loadReminderPrefs();
    prefs.enabled = toggleReminders.checked;
    const native = getNativeBridge();
    if (native) {
      try {
        await native.setReminders({ enabled: prefs.enabled });
      } catch { /* ignore */ }
    } else if (prefs.enabled) {
      prefs.lastIntervalAt = Date.now();
      await requestNotificationPermission(true);
      registerPeriodicSync();
    }
    saveReminderPrefs(prefs);
    updateReminderUIState();
    showToast(prefs.enabled ? '10 PM & 6-hour reminders enabled' : 'Reminders paused');
  }

  async function requestNotificationPermission(silent = false) {
    const native = getNativeBridge();
    if (native) {
      try {
        const res = await native.setReminders({ enabled: true });
        updateReminderUIState();
        if (!silent && res && res.notificationsGranted) showToast('Android alerts enabled!');
      } catch { /* ignore */ }
      return;
    }
    if (!('Notification' in window)) return;
    if (Notification.permission === 'default') {
      try {
        const perm = await Notification.requestPermission();
        if (perm === 'granted') {
          registerPeriodicSync();
          if (!silent) showToast('Alerts allowed!');
        }
      } catch { /* ignore */ }
    }
    updateReminderUIState();
  }

  function checkDueReminders() {
    const prefs = loadReminderPrefs();
    if (!prefs.enabled) return;

    const now = new Date();
    const today = getTodayISO();

    // 1. Daily 10:00 PM (22:00+) rich Amazon/Flipkart style check-in card
    if (now.getHours() >= 22 && prefs.lastNightlyDate !== today) {
      prefs.lastNightlyDate = today;
      prefs.lastIntervalAt = Date.now();
      saveReminderPrefs(prefs);
      triggerReminder('nightly', false);
      return;
    }

    // 2. Normal reminder every 6 hours
    if (Date.now() - prefs.lastIntervalAt >= SIX_HOURS_MS) {
      prefs.lastIntervalAt = Date.now();
      saveReminderPrefs(prefs);
      triggerReminder('interval', false);
    }
  }

  function triggerReminder(type, isPreview) {
    showInAppPromoCard(type);
    const native = getNativeBridge();
    if (native) {
      native.testNotification({ type }).catch(() => {});
      return;
    }
    sendSystemNotification(type, isPreview);
  }

  function showInAppPromoCard(type) {
    const today = getTodayISO();
    const todaySpent = expenses
      .filter((e) => e.date === today)
      .reduce((sum, e) => sum + e.amount, 0);

    const targetMonth = getTargetMonth();
    const monthSpent = expenses
      .filter((e) => e.date.slice(0, 7) === targetMonth)
      .reduce((sum, e) => sum + e.amount, 0);
    const remaining = monthlyBudget - monthSpent;

    promoTodaySpent.textContent = formatCurrency(todaySpent);
    promoMonthLeft.textContent = monthlyBudget > 0 ? formatCurrency(remaining) : 'Set budget';

    if (type === 'nightly') {
      promoCard.classList.remove('promo-card--interval');
      promoBadge.textContent = '10:00 PM · DAILY HISAB CHECK-IN';
      promoTitle.textContent = 'Aaj ka hisab likha kya?';
      promoDesc.textContent =
        todaySpent > 0
          ? `Aaj ab tak ${formatCurrency(todaySpent)} add hua hai. Koi baaki entry ya paper hisab ho toh abhi scan kar lo.`
          : 'Raat ke 10 baj gaye — aaj ke saare kharche 30 sec me add ya camera se scan kar lo!';
      promoStats.hidden = false;
    } else {
      promoCard.classList.add('promo-card--interval');
      promoBadge.textContent = '6-HOUR REMINDER';
      promoTitle.textContent = 'Quick Spend Check-in';
      promoDesc.textContent = 'Pichle 6 ghante me koi kharcha kiya ho toh abhi log kar lo taaki hisab accurate rahe.';
      promoStats.hidden = false;
    }

    promoCard.hidden = false;
  }

  async function sendSystemNotification(type, isPreview) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;

    const isNightly = type === 'nightly';
    const title = isNightly ? 'MoneyNote · 10 PM Daily Hisab' : 'MoneyNote · 6-Hr Reminder';
    const body = isNightly
      ? 'Raat ke 10 baj gaye! Aaj ka poora hisab 30 sec me add ya paper photo se scan kar lo.'
      : 'Koi kharcha kiya ho toh abhi log kar lo — budget track me rahega.';

    const options = {
      body,
      icon: './icon-192.png',
      badge: './icon-192.png',
      tag: isPreview ? `moneynote-preview-${Date.now()}` : (isNightly ? 'moneynote-nightly-10pm' : 'moneynote-6hr-reminder'),
      renotify: true,
      requireInteraction: isNightly,
      data: { action: 'add' },
      actions: [
        { action: 'add', title: '+ Add Expense' },
        { action: 'scan', title: 'Scan Hisab' },
      ],
    };

    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.ready;
        if (reg && reg.showNotification) {
          await reg.showNotification(title, options);
          return;
        }
      }
      new Notification(title, { body, icon: './icon-192.png' });
    } catch { /* fallback silently if OS blocks actions */ }
  }

  async function registerPeriodicSync() {
    if (!('serviceWorker' in navigator)) return;
    try {
      const reg = await navigator.serviceWorker.ready;
      if ('periodicSync' in reg) {
        await reg.periodicSync.register('moneynote-periodic-reminder', {
          minInterval: SIX_HOURS_MS,
        });
      }
    } catch { /* periodicSync requires installed PWA + permission */ }
  }

  function syncWidgetData(spent, remaining, count) {
    const pct = monthlyBudget > 0 ? Math.round((spent / monthlyBudget) * 100) : 0;
    const payload = {
      budget: formatCurrency(monthlyBudget),
      spent: formatCurrency(spent),
      remaining: formatCurrency(remaining),
      pct,
      count,
    };

    const native = getNativeBridge();
    if (native) {
      native.syncWidgetData(payload).catch(() => {});
    }

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then((reg) => {
          if (reg.active) {
            reg.active.postMessage({ type: 'UPDATE_WIDGET_DATA', payload });
          }
        })
        .catch(() => {});
    }
  }

  function getNativeBridge() {
    return window.Capacitor &&
      window.Capacitor.Plugins &&
      window.Capacitor.Plugins.MoneyNoteNative
      ? window.Capacitor.Plugins.MoneyNoteNative
      : null;
  }

  async function initNativeBridge() {
    window.__moneyNoteHandleAction = (action) => runQuickAction(action);
    const native = getNativeBridge();
    if (!native) return;

    try {
      const pending = await native.consumePendingAction();
      if (pending && pending.action) {
        runQuickAction(pending.action);
      }
      // Sync initial summary to Android widget immediately
      const targetMonth = getTargetMonth();
      const monthExpenses = expenses.filter((e) => e.date.slice(0, 7) === targetMonth);
      const spent = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
      syncWidgetData(spent, monthlyBudget - spent, monthExpenses.length);
    } catch { /* ignore */ }
  }

  async function handleToggleWidgetPin() {
    const enabled = toggleWidgetPin.checked;
    localStorage.setItem('budgetPlanner_widgetVisible', String(enabled));
    const native = getNativeBridge();
    if (!native) {
      showToast('Install the Android APK to enable Home Screen widget');
      return;
    }

    try {
      await native.setWidgetVisibility({ visible: enabled });
      if (enabled) {
        const caps = await native.getCapabilities();
        if (!caps.activeWidgetCount) {
          await handlePinWidgetClick();
        } else {
          showToast('Home Screen widget amounts visible');
        }
      } else {
        showToast('Home Screen widget amounts hidden');
      }
      updateReminderUIState();
    } catch {
      showToast('Could not update widget state', true);
    }
  }

  async function handlePinWidgetClick() {
    const native = getNativeBridge();
    if (!native) {
      showToast('Available in MoneyNote Android APK');
      return;
    }
    try {
      const res = await native.requestPinWidget();
      if (res && res.requested) {
        showToast('Confirm "Add" in the Android widget prompt');
      } else {
        showToast(res?.reason || 'Long-press Home Screen -> Widgets -> MoneyNote');
      }
      setTimeout(updateReminderUIState, 1200);
    } catch {
      showToast('Long-press Home Screen -> Widgets -> MoneyNote');
    }
  }

  function handleUrlAction() {
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    if (!action) return;
    runQuickAction(action);
    if (window.history && window.history.replaceState) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }

  function runQuickAction(action) {
    if (action === 'add') {
      openAddExpenseModal();
    } else if (action === 'scan') {
      openScanModal();
    } else if (action === 'summary') {
      switchTab('analytics');
    }
  }

  /* ---------- Analytics & Insights ---------- */
  function updateInsights(monthExpenses, spent) {
    const count = monthExpenses.length;
    insightTxnCount.textContent = count;

    if (count === 0) {
      insightTopCat.textContent = '—';
      insightAvg.textContent = '₹0.00';
      return;
    }

    const catMap = {};
    monthExpenses.forEach((e) => {
      catMap[e.category] = (catMap[e.category] || 0) + e.amount;
    });
    const topCat = Object.entries(catMap).sort((a, b) => b[1] - a[1])[0];
    insightTopCat.textContent = topCat[0];
    insightAvg.textContent = formatCurrency(spent / count);
  }

  function renderCharts() {
    if (typeof Chart === 'undefined') return;

    const targetMonth = getTargetMonth();
    const monthData = expenses.filter((e) => e.date.slice(0, 7) === targetMonth);

    const chartsEmpty = document.getElementById('charts-empty');
    const chartsGrid = document.querySelector('.charts-grid');

    if (monthData.length === 0) {
      chartsEmpty.style.display = 'block';
      chartsGrid.style.display = 'none';
      if (pieChart) { pieChart.destroy(); pieChart = null; }
      if (barChart) { barChart.destroy(); barChart = null; }
      return;
    }

    chartsEmpty.style.display = 'none';
    chartsGrid.style.display = 'grid';

    renderPieChart(monthData);
    renderBarChart(monthData);
  }

  function renderPieChart(data) {
    const catMap = {};
    data.forEach((e) => {
      catMap[e.category] = (catMap[e.category] || 0) + e.amount;
    });

    const labels = Object.keys(catMap);
    const values = Object.values(catMap);
    const colors = labels.map((_, i) => CHART_COLORS[i % CHART_COLORS.length]);

    if (pieChart) pieChart.destroy();

    pieChart = new Chart(document.getElementById('chart-pie'), {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data: values,
          backgroundColor: colors,
          borderWidth: 0,
          hoverOffset: 5,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        cutout: '62%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              padding: 12,
              font: { family: 'Inter', size: 11, weight: '600' },
              color: '#555',
              usePointStyle: true,
              pointStyleWidth: 9,
            },
          },
        },
      },
    });
  }

  function renderBarChart(data) {
    const dayMap = {};
    data.forEach((e) => {
      const day = e.date.slice(8, 10);
      dayMap[day] = (dayMap[day] || 0) + e.amount;
    });

    const sortedDays = Object.keys(dayMap).sort();
    const values = sortedDays.map((d) => dayMap[d]);

    if (barChart) barChart.destroy();

    barChart = new Chart(document.getElementById('chart-bar'), {
      type: 'bar',
      data: {
        labels: sortedDays.map((d) => `${parseInt(d, 10)}`),
        datasets: [{
          data: values,
          backgroundColor: 'rgba(0, 161, 155, 0.75)',
          borderRadius: 6,
          borderSkipped: false,
          maxBarThickness: 28,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: { legend: { display: false } },
        scales: {
          x: {
            grid: { display: false },
            ticks: { font: { family: 'Inter', size: 10, weight: '600' }, color: '#888' },
          },
          y: {
            beginAtZero: true,
            grid: { color: '#EEEBE6' },
            ticks: {
              font: { family: 'Inter', size: 10 },
              color: '#888',
              callback: (v) => '₹' + v.toLocaleString('en-IN'),
            },
          },
        },
      },
    });
  }

  /* ---------- Exports (CSV & PDF) ---------- */
  function handleDownloadPDF() {
    if (typeof jspdf === 'undefined' && typeof window.jspdf === 'undefined') {
      showToast('PDF library loading, try again', true);
      return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const targetMonth = getTargetMonth();
    const monthLabel = formatMonthLabel(targetMonth);

    const filtered = expenses
      .filter((e) => e.date.slice(0, 7) === targetMonth)
      .sort((a, b) => b.date.localeCompare(a.date));

    const spent = filtered.reduce((sum, e) => sum + e.amount, 0);
    const remaining = monthlyBudget - spent;

    doc.setFontSize(20);
    doc.setTextColor(0, 161, 155);
    doc.text('MoneyNote — Budget Report', 14, 22);

    doc.setFontSize(11);
    doc.setTextColor(85, 85, 85);
    doc.text(`Month: ${monthLabel}`, 14, 34);

    doc.setFontSize(12);
    doc.setTextColor(26, 26, 26);
    doc.text(`Monthly Budget:  ${formatCurrencyPlain(monthlyBudget)}`, 14, 44);
    doc.text(`Total Spent:     ${formatCurrencyPlain(spent)}`, 14, 52);
    doc.text(`Remaining:       ${formatCurrencyPlain(remaining)}`, 14, 60);

    if (filtered.length > 0) {
      const tableData = filtered.map((ex) => [
        ex.date,
        ex.category,
        ex.note || '—',
        formatCurrencyPlain(ex.amount),
      ]);

      doc.autoTable({
        startY: 70,
        head: [['Date', 'Category', 'Note', 'Amount']],
        body: tableData,
        theme: 'grid',
        headStyles: { fillColor: [0, 161, 155], textColor: 255, fontStyle: 'bold', fontSize: 9 },
        bodyStyles: { fontSize: 9, textColor: [26, 26, 26] },
        alternateRowStyles: { fillColor: [248, 247, 244] },
        styles: { cellPadding: 4, lineColor: [214, 206, 195], lineWidth: 0.3 },
      });
    } else {
      doc.setFontSize(10);
      doc.setTextColor(136, 136, 136);
      doc.text('No expenses recorded for this month.', 14, 74);
    }

    const pageHeight = doc.internal.pageSize.height;
    doc.setFontSize(8);
    doc.setTextColor(170);
    doc.text(`Generated by MoneyNote on ${new Date().toLocaleDateString('en-IN')}`, 14, pageHeight - 10);

    doc.save(`budget_report_${targetMonth}.pdf`);
    showToast('PDF downloaded');
  }

  function handleDownloadCSV() {
    const targetMonth = getTargetMonth();
    const filtered = expenses
      .filter((e) => e.date.slice(0, 7) === targetMonth)
      .sort((a, b) => b.date.localeCompare(a.date));

    const spent = filtered.reduce((sum, e) => sum + e.amount, 0);
    const remaining = monthlyBudget - spent;
    const monthLabel = formatMonthLabel(targetMonth);

    const rows = [
      ['Budget Report'],
      ['Month', monthLabel],
      ['Monthly Budget', monthlyBudget.toFixed(2)],
      ['Total Spent', spent.toFixed(2)],
      ['Remaining Balance', remaining.toFixed(2)],
      [],
      ['Date', 'Category', 'Note', 'Amount'],
      ...filtered.map((ex) => [ex.date, ex.category, ex.note || '', ex.amount.toFixed(2)]),
    ];

    const csvContent = rows
      .map((row) =>
        row.map((cell) => {
          const str = String(cell);
          return str.includes(',') || str.includes('"') || str.includes('\n')
            ? `"${str.replace(/"/g, '""')}"`
            : str;
        }).join(',')
      )
      .join('\n');

    triggerFileDownload(csvContent, `budget_report_${targetMonth}.csv`, 'text/csv;charset=utf-8;');
    showToast('CSV downloaded');
  }

  function triggerFileDownload(content, filename, mimeType) {
    const blob = new Blob(['\uFEFF' + content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  /* ---------- Storage ---------- */
  function loadExpenses() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveExpenses() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
  }

  function loadBudget() {
    return parseFloat(localStorage.getItem(BUDGET_KEY)) || 0;
  }

  function saveBudget() {
    localStorage.setItem(BUDGET_KEY, String(monthlyBudget));
  }

  /* ---------- Helpers ---------- */
  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function formatCurrency(n) {
    return '₹' + Number(n).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  function formatCurrencyPlain(n) {
    return '\u20B9' + Number(n).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  function formatMonthLabel(yyyymm) {
    const [y, m] = yyyymm.split('-');
    const date = new Date(Number(y), Number(m) - 1);
    return date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  }

  function formatDate(iso) {
    const d = new Date(iso + 'T00:00:00');
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }

  function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str == null ? '' : String(str);
    return div.innerHTML;
  }

  let toastTimer;
  function showToast(msg, danger = false) {
    clearTimeout(toastTimer);
    toast.textContent = msg;
    toast.className = 'toast show' + (danger ? ' toast--danger' : '');
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
    }, 2600);
  }

  document.addEventListener('DOMContentLoaded', init);
})();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('service-worker.js')
      .catch((err) => console.log('SW failed:', err));
  });
}
