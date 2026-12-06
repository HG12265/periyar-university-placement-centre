import { db, fail, required, cleaned, toDate, urlOf } from './core.js';
import { workbookResponse } from './excel.js';

export const driveInclude = {
  job: {
    include: {
      company: { select: { id: true, name: true, userId: true } },
      departments: { include: { department: true } },
      programmes: { include: { programme: true } },
      years: true
    }
  },
  company: {
    select: {
      id: true,
      name: true,
      logoFileId: true,
      user: { select: { email: true } }
    }
  },
  _count: {
    select: { attendances: true }
  }
};

/**
 * Validates PlacementDrive create/update payload.
 */
export function parseDrivePayload(body = {}, defaultTitle = '') {
  const title = cleaned(body.title, 191) || cleaned(defaultTitle, 191);
  if (!title) fail(400, 'Drive title is required');

  if (!body.driveDate) fail(400, 'Drive date & time is required');
  const driveDate = toDate(body.driveDate);
  const venue = required(body.venue, 'Drive venue / location', 255);
  const notes = cleaned(body.notes, 2000) || null;

  let status = 'SCHEDULED';
  if (body.status !== undefined && body.status !== null && body.status !== '') {
    status = String(body.status).toUpperCase();
    if (!['SCHEDULED', 'COMPLETED', 'CANCELLED'].includes(status)) {
      fail(400, 'Invalid drive status');
    }
  }

  return { title, driveDate, venue, notes, status };
}

function formatDriveDateTime(date) {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Kolkata'
    }).format(new Date(date));
  } catch {
    return new Date(date).toISOString().slice(0, 16).replace('T', ' ');
  }
}

/**
 * Sends in-app notifications for a placement drive to:
 * - All active University Admins
 * - Eligible Department Coordinators (or all active Coordinators if "All Departments")
 * - Eligible active Students matching job departments, programmes & passing years
 */
export async function notifyDriveAudience(job, drive, companyName, action = 'SCHEDULED') {
  const deptIds = [...new Set((job.departments || []).map((d) => d.departmentId))];
  const progDeptIds = [
    ...new Set(
      (job.programmes || [])
        .map((p) => p.programme?.departmentId)
        .filter(Boolean)
    )
  ];
  const coordDeptIds = deptIds.length > 0 ? deptIds : progDeptIds;

  const studentWhere = { user: { status: 'ACTIVE' } };
  if (job.departments?.length) {
    studentWhere.departmentId = { in: deptIds };
  }
  if (job.programmes?.length) {
    studentWhere.programmeId = { in: job.programmes.map((p) => p.programmeId) };
  }
  if (job.years?.length) {
    studentWhere.passingYear = { in: job.years.map((y) => y.year) };
  }

  const coordinatorWhere = {
    user: { status: 'ACTIVE' },
    ...(coordDeptIds.length > 0 ? { departmentId: { in: coordDeptIds } } : {})
  };

  const [admins, coordinators, students] = await Promise.all([
    db.user.findMany({
      where: { role: 'UNIVERSITY_ADMIN', status: 'ACTIVE' },
      select: { id: true }
    }),
    db.coordinator.findMany({
      where: coordinatorWhere,
      select: { userId: true }
    }),
    db.student.findMany({
      where: studentWhere,
      select: { userId: true }
    })
  ]);

  const userIds = new Set([
    ...admins.map((a) => a.id),
    ...coordinators.map((c) => c.userId),
    ...students.map((s) => s.userId)
  ]);

  const verb =
    action === 'CANCELLED'
      ? 'Drive Cancelled'
      : action === 'UPDATED'
        ? 'Drive Rescheduled'
        : 'New Placement Drive';
  const when = formatDriveDateTime(drive.driveDate);
  const message = `${verb}: ${companyName} - ${job.title} (${drive.title}) on ${when} at ${drive.venue}`.slice(
    0,
    500
  );

  if (userIds.size > 0) {
    await db.notification.createMany({
      data: [...userIds].map((userId) => ({ userId, message }))
    });
  }

  return {
    admins: admins.length,
    coordinators: coordinators.length,
    students: students.length,
    totalNotified: userIds.size
  };
}

/**
 * Exports Drive Attendance records to an Excel (.xlsx) workbook.
 */
export async function exportDriveAttendanceWorkbook(res, drive, attendanceRows) {
  const headers = [
    ['registrationNo', 'Registration No', 20],
    ['studentName', 'Student Name', 24],
    ['department', 'Department', 24],
    ['programme', 'Programme', 26],
    ['passingYear', 'Passing Year', 14],
    ['email', 'Email Address', 28],
    ['phone', 'Mobile Number', 18],
    ['applicationStatus', 'Job Application', 22],
    ['attendedAt', 'Marked Attended On', 22]
  ];

  const rows = attendanceRows.map((a) => ({
    registrationNo: a.student?.registrationNo || '',
    studentName: a.student?.user?.fullName || '',
    department: a.student?.department?.name || '',
    programme: a.student?.programme?.name || '',
    passingYear: a.student?.passingYear || '',
    email: a.student?.user?.email || '',
    phone: a.student?.phone || '',
    applicationStatus: a.applicationStatus
      ? `Applied (${a.applicationStatus})`
      : 'Walk-in (Not Applied)',
    attendedAt: a.attendedAt ? formatDriveDateTime(a.attendedAt) : ''
  }));

  const safeTitle = `${drive.company?.name || 'Company'}_${drive.job?.title || 'Drive'}_Attendance`;
  await workbookResponse(res, safeTitle, headers, rows);
}

/**
 * Validates Admin-posted Other Job Opportunity payloads for the Home Page showcase.
 */
export function parseOtherOpportunityPayload(body = {}) {
  const title = required(body.title, 'Job Title / Role', 191);
  const organization = required(body.organization, 'Company / Organization Name', 191);
  const jobType = cleaned(body.jobType, 80) || 'Off-Campus';
  const location = cleaned(body.location, 191) || null;
  const salary = cleaned(body.salary, 120) || null;
  const eligibility = cleaned(body.eligibility, 255) || null;
  const applyLink = urlOf(cleaned(body.applyLink, 500));
  const description = cleaned(body.description, 4000) || null;

  let deadline = null;
  if (body.deadline instanceof Date) {
    deadline = Number.isNaN(body.deadline.getTime()) ? null : body.deadline;
  } else {
    const rawDeadline = cleaned(body.deadline, 60);
    if (rawDeadline) {
      deadline = /^\d{4}-\d{2}-\d{2}$/.test(rawDeadline)
        ? toDate(`${rawDeadline}T18:29:59.999Z`)
        : toDate(rawDeadline);
    }
  }

  const active =
    body.active === false ||
    body.active === 'false' ||
    body.active === 'INACTIVE' ||
    body.active === 0
      ? false
      : true;

  const attachmentFileId = cleaned(body.attachmentFileId, 36) || null;
  const attachmentName = attachmentFileId ? cleaned(body.attachmentName, 255) || null : null;
  const attachmentMime = attachmentFileId ? cleaned(body.attachmentMime, 120) || null : null;

  return {
    title,
    organization,
    jobType,
    location,
    salary,
    eligibility,
    applyLink,
    description,
    attachmentFileId,
    attachmentName,
    attachmentMime,
    deadline,
    active
  };
}

/**
 * Fetches active, non-expired Other Job Opportunities for Home Page and Student views.
 */
export function activeOtherOpportunities() {
  const now = new Date();
  return db.otherOpportunity.findMany({
    where: {
      active: true,
      OR: [{ deadline: null }, { deadline: { gte: now } }]
    },
    orderBy: { createdAt: 'desc' },
    take: 24
  });
}
