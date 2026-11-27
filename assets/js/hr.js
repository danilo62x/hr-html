/* ===== HR stores — mirror the React zustand stores. =====
   People  (key "hr-people"):  employees / departments / filters + CRUD
   Recruit (key "hr-recruit"): jobs / candidates / jobFilter + moveStage
   Time    (key "hr-time"):    entries / requests / period + approve/reject/addRequest
   Payroll (key "hr-payroll"): payslips / period + setPeriod
   Each store exposes get()/subscribe(cb) so pages can re-render after a mutation. */
(function (global) {
  function clone(v) {
    return JSON.parse(JSON.stringify(v));
  }
  const todayISO = () => new Date().toISOString().slice(0, 10);

  // ========================================================================
  // People store
  // ========================================================================
  const People = (function () {
    const STORAGE_KEY = 'hr-people';
    const EMPTY_FILTERS = { query: '', departmentId: '', status: '', contract: '' };
    const _P = ['1500648767791-00dcc994a43e','1494790108377-be9c29b29330','1507003211169-0a1dd7228f2d','1438761681033-6461ffad8d80','1633332755192-727a05c4013d','1573496359142-b8d87734a5a2'];
    const _h = (s) => { s = String(s); var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
    const av = (id) => `https://images.unsplash.com/photo-${_P[_h('hr-' + id) % _P.length]}?w=160&h=160&fit=crop&q=70&auto=format`;
    let seq = 1000;
    const nextId = () => ++seq;

    let state = {
      employees: clone(Data.EMPLOYEES),
      departments: clone(Data.DEPARTMENTS),
      filters: { ...EMPTY_FILTERS },
    };
    const listeners = new Set();

    function load() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const p = JSON.parse(raw);
          state = {
            employees: p.employees || state.employees,
            departments: p.departments || state.departments,
            filters: { ...EMPTY_FILTERS, ...(p.filters || {}) },
          };
          const maxId = Math.max(0, ...state.employees.map((e) => e.id));
          if (maxId >= seq) seq = maxId + 1;
        }
      } catch (_) {}
    }
    function persist() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ employees: state.employees, departments: state.departments, filters: state.filters }));
      } catch (_) {}
    }
    function emit() {
      persist();
      listeners.forEach((cb) => cb(state));
    }
    load();

    return {
      get: () => state,
      subscribe(cb) { listeners.add(cb); return () => listeners.delete(cb); },
      addEmployee(e) {
        const id = nextId();
        const employee = { ...e, id, avatar: av(id) };
        state.employees = [employee, ...state.employees];
        emit();
        return employee;
      },
      updateEmployee(id, patch) {
        state.employees = state.employees.map((e) => (e.id === id ? { ...e, ...patch } : e));
        emit();
      },
      removeEmployee(id) {
        state.employees = state.employees.filter((e) => e.id !== id);
        emit();
      },
      setFilters(patch) {
        state.filters = { ...state.filters, ...patch };
        emit();
      },
      resetFilters() {
        state.filters = { ...EMPTY_FILTERS };
        emit();
      },
    };
  })();

  // ========================================================================
  // Recruit store (ATS)
  // ========================================================================
  const Recruit = (function () {
    const STORAGE_KEY = 'hr-recruit';
    const av = (id) => `https://images.unsplash.com/photo-${_P[_h('cand-' + id) % _P.length]}?w=120&h=120&fit=crop&q=70&auto=format`;
    let seq = 2000;
    const nextId = () => ++seq;

    let state = {
      jobs: clone(Data.JOBS),
      candidates: clone(Data.CANDIDATES),
      jobFilter: '',
    };
    const listeners = new Set();

    function load() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const p = JSON.parse(raw);
          state = {
            jobs: p.jobs || state.jobs,
            candidates: p.candidates || state.candidates,
            jobFilter: p.jobFilter != null ? p.jobFilter : '',
          };
          const maxId = Math.max(0, ...state.candidates.map((c) => c.id), ...state.jobs.map((j) => j.id));
          if (maxId >= seq) seq = maxId + 1;
        }
      } catch (_) {}
    }
    function persist() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ jobs: state.jobs, candidates: state.candidates, jobFilter: state.jobFilter }));
      } catch (_) {}
    }
    function emit() {
      persist();
      listeners.forEach((cb) => cb(state));
    }
    load();

    return {
      get: () => state,
      subscribe(cb) { listeners.add(cb); return () => listeners.delete(cb); },
      addCandidate(c) {
        const id = nextId();
        const candidate = { ...c, id, avatar: av(id), appliedAt: todayISO() };
        state.candidates = [candidate, ...state.candidates];
        emit();
        return candidate;
      },
      updateCandidate(id, patch) {
        state.candidates = state.candidates.map((c) => (c.id === id ? { ...c, ...patch } : c));
        emit();
      },
      removeCandidate(id) {
        state.candidates = state.candidates.filter((c) => c.id !== id);
        emit();
      },
      moveStage(id, stage) {
        state.candidates = state.candidates.map((c) => (c.id === id ? { ...c, stage } : c));
        emit();
      },
      addJob(j) {
        const id = nextId();
        const job = { ...j, id, postedAt: todayISO() };
        state.jobs = [job, ...state.jobs];
        emit();
        return job;
      },
      updateJob(id, patch) {
        state.jobs = state.jobs.map((j) => (j.id === id ? { ...j, ...patch } : j));
        emit();
      },
      setJobFilter(jobId) {
        state.jobFilter = jobId;
        emit();
      },
    };
  })();

  // ========================================================================
  // Time store (attendance + leave)
  // ========================================================================
  const Time = (function () {
    const STORAGE_KEY = 'hr-time';
    let seq = 3000;
    const nextId = () => ++seq;

    let state = {
      entries: clone(Data.TIME_ENTRIES),
      requests: clone(Data.LEAVE_REQUESTS),
      period: { from: '2026-05-25', to: '2026-05-29' },
    };
    const listeners = new Set();

    function load() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const p = JSON.parse(raw);
          state = {
            entries: p.entries || state.entries,
            requests: p.requests || state.requests,
            period: p.period || state.period,
          };
          const maxId = Math.max(0, ...state.requests.map((r) => r.id));
          if (maxId >= seq) seq = maxId + 1;
        }
      } catch (_) {}
    }
    function persist() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ entries: state.entries, requests: state.requests, period: state.period }));
      } catch (_) {}
    }
    function emit() {
      persist();
      listeners.forEach((cb) => cb(state));
    }
    load();

    return {
      get: () => state,
      subscribe(cb) { listeners.add(cb); return () => listeners.delete(cb); },
      approve(id) {
        state.requests = state.requests.map((r) => (r.id === id ? { ...r, status: 'approved' } : r));
        emit();
      },
      reject(id) {
        state.requests = state.requests.map((r) => (r.id === id ? { ...r, status: 'rejected' } : r));
        emit();
      },
      addRequest(r) {
        const id = nextId();
        const request = { ...r, id, status: 'pending', requestedAt: todayISO() };
        state.requests = [request, ...state.requests];
        emit();
        return request;
      },
      setPeriod(from, to) {
        state.period = { from, to };
        emit();
      },
    };
  })();

  // ========================================================================
  // Payroll store
  // ========================================================================
  const Payroll = (function () {
    const STORAGE_KEY = 'hr-payroll';
    let state = {
      payslips: clone(Data.PAYSLIPS),
      period: '2026-05',
    };
    const listeners = new Set();

    function load() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const p = JSON.parse(raw);
          if (p.period) state.period = p.period;
        }
      } catch (_) {}
    }
    function persist() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ period: state.period }));
      } catch (_) {}
    }
    function emit() {
      persist();
      listeners.forEach((cb) => cb(state));
    }
    load();

    return {
      get: () => state,
      subscribe(cb) { listeners.add(cb); return () => listeners.delete(cb); },
      setPeriod(period) {
        state.period = period;
        emit();
      },
    };
  })();

  global.People = People;
  global.Recruit = Recruit;
  global.Time = Time;
  global.Payroll = Payroll;
})(window);
