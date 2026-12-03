import { cleaned, fail, integer, required } from './core.js';
import { workbookResponse } from './excel.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[\d\s\-()]{7,20}$/;

function namedEmail(value, label) {
  const email = required(value, label, 191).toLowerCase();
  if (!EMAIL_RE.test(email)) {
    fail(400, `Invalid ${label}`);
  }
  return email;
}

/**
 * Validates and normalizes the 10 required fields of an affiliated college placement record.
 */
export function parsePlacementPayload(body = {}) {
  const passingYear = integer(body.passingYear, 'Passing Year');
  if (passingYear < 1980 || passingYear > 2100) {
    fail(400, 'Passing Year must be between 1980 and 2100');
  }

  const studentPhone = required(body.studentPhone, 'Student Mobile Number', 40);
  if (!PHONE_RE.test(studentPhone)) {
    fail(400, 'Enter a valid Student Mobile Number');
  }

  return {
    companyName: required(body.companyName, 'Company Name', 191),
    companyEmail: namedEmail(body.companyEmail, 'Company Mail ID'),
    studentName: required(body.studentName, 'Student Name', 191),
    department: required(body.department, 'Department', 191),
    role: required(body.role, 'Position / Role', 191),
    passingYear,
    package: required(body.package, 'Package', 100),
    workLocation: required(body.workLocation, 'Company Address / Work Location', 255),
    studentPhone,
    studentEmail: namedEmail(body.studentEmail, 'Student Mail ID')
  };
}

/**
 * Builds a Prisma `where` clause for filtering affiliated college placements.
 */
export function buildPlacementWhere(query = {}, fixedCollegeId = null) {
  const where = {};
  const collegeId = fixedCollegeId || cleaned(query.collegeId, 36);
  if (collegeId) where.collegeId = collegeId;

  const yearRaw = cleaned(query.passingYear, 10);
  if (yearRaw) {
    where.passingYear = integer(yearRaw, 'Passing Year');
  }

  const department = cleaned(query.department, 191);
  if (department) where.department = department;

  const q = cleaned(query.q, 120);
  if (q) {
    const or = [
      { studentName: { contains: q } },
      { studentEmail: { contains: q } },
      { studentPhone: { contains: q } },
      { companyName: { contains: q } },
      { companyEmail: { contains: q } },
      { department: { contains: q } },
      { role: { contains: q } },
      { workLocation: { contains: q } }
    ];
    if (!fixedCollegeId) {
      or.push({ college: { name: { contains: q } } });
    }
    where.OR = or;
  }

  return where;
}

/**
 * Groups placement records into summary metrics, department breakdown, and year breakdown.
 */
export function summarizePlacements(items) {
  const companies = new Set();
  const deptCounts = new Map();
  const yearCounts = new Map();

  for (const row of items) {
    companies.add(row.companyName.trim().toLowerCase());
    const deptKey = row.department.trim();
    deptCounts.set(deptKey, (deptCounts.get(deptKey) || 0) + 1);
    const yearKey = String(row.passingYear);
    yearCounts.set(yearKey, (yearCounts.get(yearKey) || 0) + 1);
  }

  return {
    totalPlacements: items.length,
    uniqueCompanies: companies.size,
    uniqueDepartments: deptCounts.size,
    byDepartment: [...deptCounts.entries()]
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count),
    byYear: [...yearCounts.entries()]
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => Number(a.label) - Number(b.label))
  };
}

/**
 * Streams affiliated college placements to an Excel download response.
 */
export async function exportPlacementsWorkbook(res, title, items, includeCollege = false) {
  const baseHeaders = [
    ['studentName', 'Student Name', 24],
    ['studentEmail', 'Student Mail ID', 28],
    ['studentPhone', 'Student Mobile Number', 20],
    ['department', 'Department', 22],
    ['passingYear', 'Passing Year', 14],
    ['companyName', 'Company Name', 24],
    ['companyEmail', 'Company Mail ID', 28],
    ['role', 'Position (Role)', 24],
    ['package', 'Package', 16],
    ['workLocation', 'Company Address (Work Location)', 30],
    ['createdAt', 'Recorded On', 14]
  ];

  const headers = includeCollege
    ? [['collegeName', 'College Name', 28], ['collegeEmail', 'College Mail', 28], ...baseHeaders]
    : baseHeaders;

  const rows = items.map((r) => ({
    collegeName: r.college?.name || '',
    collegeEmail: r.college?.user?.email || '',
    studentName: r.studentName,
    studentEmail: r.studentEmail,
    studentPhone: r.studentPhone,
    department: r.department,
    passingYear: r.passingYear,
    companyName: r.companyName,
    companyEmail: r.companyEmail,
    role: r.role,
    package: r.package,
    workLocation: r.workLocation,
    createdAt: r.createdAt ? new Date(r.createdAt).toISOString().slice(0, 10) : ''
  }));

  await workbookResponse(res, title, headers, rows);
}
