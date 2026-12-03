import { fail, integer } from './core.js';
import { workbookResponse } from './excel.js';

function nonNegativeInt(value, label) {
  if (value === undefined || value === null || String(value).trim() === '') {
    fail(400, `${label} is required`);
  }
  const n = integer(value, label);
  if (n < 0) {
    fail(400, `${label} cannot be negative`);
  }
  return n;
}

/**
 * Validates totalStudents and placedStudents counts submitted by an Affiliated College.
 */
export function parseCollegeCounts(body = {}) {
  const totalStudents = nonNegativeInt(body.totalStudents, 'Total No. of Students');
  const placedStudents = nonNegativeInt(body.placedStudents, 'No. of Students Placed');

  if (placedStudents > totalStudents) {
    fail(400, 'No. of Students Placed cannot exceed Total No. of Students');
  }

  return { totalStudents, placedStudents };
}

/**
 * Exports all Affiliated Colleges' student count summary to an Excel (.xlsx) response.
 */
export async function exportCollegesWorkbook(res, title, colleges) {
  const headers = [
    ['name', 'College Name', 32],
    ['email', 'College Mail', 30],
    ['code', 'College Code', 16],
    ['city', 'City / District', 20],
    ['phone', 'Phone', 18],
    ['totalStudents', 'Total No. of Students', 22],
    ['placedStudents', 'No. of Students Placed', 22],
    ['placementRate', 'Placement %', 14],
    ['status', 'Account Status', 16],
    ['updatedAt', 'Last Updated', 16]
  ];

  const rows = colleges.map((c) => {
    const total = c.totalStudents ?? 0;
    const placed = c.placedStudents ?? 0;
    const rate = total > 0 ? `${((placed / total) * 100).toFixed(1)}%` : '0%';
    return {
      name: c.name || '',
      email: c.user?.email || '',
      code: c.code || '',
      city: c.city || '',
      phone: c.phone || '',
      totalStudents: total,
      placedStudents: placed,
      placementRate: rate,
      status: c.user?.status || 'ACTIVE',
      updatedAt: c.updatedAt ? new Date(c.updatedAt).toISOString().slice(0, 10) : ''
    };
  });

  await workbookResponse(res, title, headers, rows);
}
