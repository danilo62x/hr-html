/* ===== Query helpers — generic table search/sort/paginate + HR domain filters/metrics =====
   Generic helpers back the DataTable; HR helpers port React src/data/query.ts. */
(function (global) {
  // ---- Generic table helpers (search / sort / paginate) ----
  function getValue(row, key) {
    return key.split('.').reduce((o, k) => (o == null ? o : o[k]), row);
  }
  function searchRows(list, query, keys) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return list;
    return list.filter((row) =>
      keys.some((k) => {
        const v = getValue(row, k);
        return v != null && String(v).toLowerCase().includes(q);
      })
    );
  }
  function sortRows(list, key, dir) {
    if (!key) return list;
    const out = [...list];
    out.sort((a, b) => {
      const av = getValue(a, key);
      const bv = getValue(b, key);
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'number' && typeof bv === 'number') return dir === 'desc' ? bv - av : av - bv;
      const cmp = String(av).localeCompare(String(bv));
      return dir === 'desc' ? -cmp : cmp;
    });
    return out;
  }
  function paginate(list, page, perPage) {
    const start = (page - 1) * perPage;
    return list.slice(start, start + perPage);
  }
  function pageCount(total, perPage) {
    return Math.max(1, Math.ceil(total / perPage));
  }

  // ---- Employees ----
  function searchEmployees(list, query) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.role.toLowerCase().includes(q)
    );
  }
  function filterEmployees(list, f) {
    f = f || {};
    let out = list;
    if (f.query) out = searchEmployees(out, f.query);
    if (f.departmentId) out = out.filter((e) => e.departmentId === Number(f.departmentId));
    if (f.status) out = out.filter((e) => e.status === f.status);
    if (f.contract) out = out.filter((e) => e.contract === f.contract);
    return out;
  }
  function departmentName(departments, id) {
    const d = departments.find((x) => x.id === id);
    return d ? d.name : '—';
  }
  function managerName(employees, id) {
    if (id == null) return '—';
    const e = employees.find((x) => x.id === id);
    return e ? e.name : '—';
  }
  function employeeById(employees, id) {
    return employees.find((e) => e.id === id);
  }

  // ---- Candidates / ATS ----
  function candidatesByStage(list, jobId) {
    const out = {};
    for (const s of Data.STAGES) out[s.id] = [];
    for (const c of list) {
      if (jobId && c.jobId !== Number(jobId)) continue;
      (out[c.stage] = out[c.stage] || []).push(c);
    }
    return out;
  }
  function jobTitle(jobs, id) {
    const j = jobs.find((x) => x.id === id);
    return j ? j.title : '—';
  }
  function candidateCount(candidates, jobId) {
    return candidates.filter((c) => c.jobId === jobId).length;
  }

  // ---- Jobs (public careers filters) ----
  function filterJobs(list, f) {
    f = f || {};
    let out = list;
    if (f.query) {
      const q = f.query.trim().toLowerCase();
      out = out.filter((j) => j.title.toLowerCase().includes(q) || j.summary.toLowerCase().includes(q));
    }
    if (f.departmentId) out = out.filter((j) => j.departmentId === Number(f.departmentId));
    if (f.mode) out = out.filter((j) => j.mode === f.mode);
    if (f.status) out = out.filter((j) => j.status === f.status);
    return out;
  }

  // ---- Time & leave ----
  function timeEntriesByPeriod(list, from, to) {
    return list.filter((e) => (!from || e.date >= from) && (!to || e.date <= to));
  }
  function pendingRequests(requests) {
    return requests.filter((r) => r.status === 'pending');
  }

  // ---- Payslips ----
  function payslipsByPeriod(list, period) {
    return list.filter((p) => p.period === period);
  }
  function payrollTotal(list, period) {
    return payslipsByPeriod(list, period).reduce((s, p) => s + p.net, 0);
  }

  // ---- Derived dashboard metrics ----
  function headcount(employees) {
    return employees.filter((e) => e.status !== 'terminated').length;
  }
  function turnover() {
    const terminations = Data.DASHBOARD_SERIES.terminations.reduce((s, n) => s + n, 0);
    const avgHead = Data.DASHBOARD_SERIES.headcount.reduce((s, n) => s + n, 0) / Data.DASHBOARD_SERIES.headcount.length;
    return Math.round((terminations / avgHead) * 100);
  }
  function absenteeism(entries) {
    if (entries.length === 0) return 0;
    const absent = entries.filter((e) => e.status === 'absent').length;
    return Math.round((absent / entries.length) * 1000) / 10;
  }
  function computeMetrics(employees, entries, payslips, period) {
    return {
      headcount: headcount(employees),
      turnover: turnover(),
      absenteeism: absenteeism(entries),
      payrollCost: payrollTotal(payslips, period),
    };
  }
  function headByDepartment(employees, departments) {
    return departments.map((d) => ({
      department: d,
      count: employees.filter((e) => e.departmentId === d.id && e.status !== 'terminated').length,
    }));
  }
  function hiresVsTerminations() {
    return {
      categories: Data.DASHBOARD_SERIES.categories,
      hires: Data.DASHBOARD_SERIES.hires,
      terminations: Data.DASHBOARD_SERIES.terminations,
    };
  }
  function headcountSeries() {
    return { categories: Data.DASHBOARD_SERIES.categories, values: Data.DASHBOARD_SERIES.headcount };
  }
  function birthdays(employees, month) {
    if (month == null) month = new Date().getMonth();
    return employees
      .filter((e) => e.status !== 'terminated' && new Date(e.birthday).getMonth() === month)
      .sort((a, b) => new Date(a.birthday).getDate() - new Date(b.birthday).getDate());
  }

  global.Query = {
    searchRows,
    sortRows,
    paginate,
    pageCount,
    searchEmployees,
    filterEmployees,
    departmentName,
    managerName,
    employeeById,
    candidatesByStage,
    jobTitle,
    candidateCount,
    filterJobs,
    timeEntriesByPeriod,
    pendingRequests,
    payslipsByPeriod,
    payrollTotal,
    headcount,
    turnover,
    absenteeism,
    computeMetrics,
    headByDepartment,
    hiresVsTerminations,
    headcountSeries,
    birthdays,
  };
})(window);
