/**
 * ============================================================================
 * PERIYAR UNIVERSITY PLACEMENT MANAGEMENT PORTAL - ANALYTICS AGGREGATORS
 * ============================================================================
 *
 * Shared aggregation builders for Department-wise, Programme-wise, and Year-wise
 * placement and recruitment analytics across Admin, Coordinator, and Company portals.
 */

/**
 * Builds institutional Department-wise, Programme-wise, and Year-wise placement analytics.
 */
export function buildInstitutionalAnalytics({
  departments = [],
  students = [],
  applications = []
}) {
  const pct = (num, den) => (den > 0 ? Math.round((num / den) * 1000) / 10 : 0);

  // Pre-index applications by student & group keys
  const appsByDept = new Map();
  const appsByProg = new Map();
  const appsByYear = new Map();

  for (const a of applications) {
    const s = a.student;
    if (!s) continue;

    if (!appsByDept.has(s.departmentId)) appsByDept.set(s.departmentId, []);
    appsByDept.get(s.departmentId).push(a);

    if (!appsByProg.has(s.programmeId)) appsByProg.set(s.programmeId, []);
    appsByProg.get(s.programmeId).push(a);

    const yr = s.passingYear;
    if (yr) {
      if (!appsByYear.has(yr)) appsByYear.set(yr, []);
      appsByYear.get(yr).push(a);
    }
  }

  const summarize = (bucketStudents, bucketApps) => {
    const appliedSet = new Set(bucketApps.map((a) => a.studentId));
    const selectedApps = bucketApps.filter((a) => a.status === 'SELECTED');
    const placedSet = new Set(selectedApps.map((a) => a.studentId));
    const acceptedApps = selectedApps.filter((a) => a.offerStatus === 'ACCEPTED');
    const acceptedSet = new Set(acceptedApps.map((a) => a.studentId));
    const totalStudents = bucketStudents.length;

    return {
      students: totalStudents,
      appliedStudents: appliedSet.size,
      applications: bucketApps.length,
      shortlisted: bucketApps.filter((a) => a.status === 'SHORTLISTED').length,
      placed: placedSet.size,
      offers: selectedApps.length,
      acceptedOffers: acceptedApps.length,
      acceptedStudents: acceptedSet.size,
      placementRate: pct(placedSet.size, totalStudents)
    };
  };

  // 1. Department-wise analytics
  const byDepartment = departments.map((d) => {
    const deptStudents = students.filter((s) => s.departmentId === d.id);
    const deptApps = appsByDept.get(d.id) || [];
    const metrics = summarize(deptStudents, deptApps);

    const programmes = (d.programmes || []).map((p) => {
      const progStudents = deptStudents.filter((s) => s.programmeId === p.id);
      const progApps = appsByProg.get(p.id) || [];
      const progMetrics = summarize(progStudents, progApps);
      return {
        id: p.id,
        name: p.name,
        code: p.code || null,
        level: p.level,
        departmentId: d.id,
        departmentName: d.name,
        years: [
          ...new Set(
            progApps
              .filter((a) => a.status === 'SELECTED')
              .map((a) => a.student.passingYear)
          )
        ].sort((a, b) => b - a),
        ...progMetrics
      };
    });

    return {
      id: d.id,
      name: d.name,
      code: d.code || null,
      ...metrics,
      programmesCount: programmes.length,
      programmes
    };
  });

  // 2. Programme-wise analytics (flat list across departments)
  const byProgramme = byDepartment
    .flatMap((d) => d.programmes)
    .sort((a, b) => b.placed - a.placed || b.students - a.students || a.name.localeCompare(b.name));

  // 3. Year-wise analytics
  const allYears = [
    ...new Set([
      ...students.map((s) => s.passingYear).filter(Boolean),
      ...Array.from(appsByYear.keys())
    ])
  ].sort((a, b) => a - b);

  const byYear = allYears.map((yr) => {
    const yrStudents = students.filter((s) => s.passingYear === yr);
    const yrApps = appsByYear.get(yr) || [];
    return {
      year: yr,
      label: `Batch ${yr}`,
      ...summarize(yrStudents, yrApps)
    };
  });

  return { byDepartment, byProgramme, byYear };
}

/**
 * Builds recruiter/company applicant pipeline breakdown by Department, Programme, and Year.
 */
export function buildCompanyAnalytics(applications = []) {
  const pct = (num, den) => (den > 0 ? Math.round((num / den) * 1000) / 10 : 0);

  const groupMetrics = (items) => {
    const selected = items.filter((a) => a.status === 'SELECTED');
    const accepted = selected.filter((a) => a.offerStatus === 'ACCEPTED').length;
    const declined = selected.filter((a) => a.offerStatus === 'DECLINED').length;
    return {
      applications: items.length,
      shortlisted: items.filter((a) => a.status === 'SHORTLISTED').length,
      selected: selected.length,
      accepted,
      declined,
      rejected: items.filter((a) => a.status === 'REJECTED').length,
      selectionRate: pct(selected.length, items.length)
    };
  };

  const deptBuckets = new Map();
  const progBuckets = new Map();
  const yearBuckets = new Map();

  for (const a of applications) {
    const s = a.student;
    if (!s) continue;

    if (s.department) {
      if (!deptBuckets.has(s.departmentId)) {
        deptBuckets.set(s.departmentId, {
          id: s.departmentId,
          name: s.department.name,
          code: s.department.code || null,
          items: []
        });
      }
      deptBuckets.get(s.departmentId).items.push(a);
    }

    if (s.programme) {
      if (!progBuckets.has(s.programmeId)) {
        progBuckets.set(s.programmeId, {
          id: s.programmeId,
          name: s.programme.name,
          level: s.programme.level,
          departmentName: s.department?.name || '—',
          items: []
        });
      }
      progBuckets.get(s.programmeId).items.push(a);
    }

    if (s.passingYear) {
      if (!yearBuckets.has(s.passingYear)) {
        yearBuckets.set(s.passingYear, {
          year: s.passingYear,
          label: `Batch ${s.passingYear}`,
          items: []
        });
      }
      yearBuckets.get(s.passingYear).items.push(a);
    }
  }

  const byDepartment = Array.from(deptBuckets.values())
    .map(({ items, ...meta }) => ({ ...meta, ...groupMetrics(items) }))
    .sort((a, b) => b.applications - a.applications || a.name.localeCompare(b.name));

  const byProgramme = Array.from(progBuckets.values())
    .map(({ items, ...meta }) => ({ ...meta, ...groupMetrics(items) }))
    .sort((a, b) => b.applications - a.applications || a.name.localeCompare(b.name));

  const byYear = Array.from(yearBuckets.values())
    .map(({ items, ...meta }) => ({ ...meta, ...groupMetrics(items) }))
    .sort((a, b) => a.year - b.year);

  return { byDepartment, byProgramme, byYear };
}
