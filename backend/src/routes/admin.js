/**
 * ============================================================================
 * PERIYAR UNIVERSITY PLACEMENT MANAGEMENT PORTAL - PLACEMENT ADMIN ROUTES
 * ============================================================================
 * 
 * Provides:
 * - GET    /api/admin/dashboard             - University-wide placement statistics and departmental breakdown.
 * - GET    /api/admin/departments           - Active departments, associated programmes, and student counts.
 * - POST   /api/admin/departments           - Create new academic department.
 * - PATCH  /api/admin/departments/:id       - Update department name/code/status.
 * - POST   /api/admin/departments/:id/programmes - Add programme (UG/PG) under department.
 * - PATCH  /api/admin/programmes/:id        - Update programme.
 * - GET    /api/admin/companies             - List registered recruiters and posted job counts.
 * - POST   /api/admin/companies             - Provision recruiter account.
 * - PATCH  /api/admin/companies/:id         - Update recruiter profile / active status.
 * - GET    /api/admin/coordinators          - List department placement coordinators.
 * - POST   /api/admin/coordinators          - Provision department coordinator.
 * - PATCH  /api/admin/coordinators/:id       - Update coordinator assignment / status.
 * - GET    /api/admin/jobs                  - List all posted drives.
 * - PATCH  /api/admin/jobs/:id/review       - Approve or reject job postings with reasons.
 * - GET    /api/admin/reports               - Placement analytics and filterable selected student records.
 * - GET    /api/admin/reports/export        - Export full university placement report (.xlsx).
 * - CRUD   /api/admin/announcements         - Circulars broadcasted to department coordinators.
 */

import { Router } from 'express';
import bcrypt from 'bcryptjs';
import {
  db,
  asyncRoute,
  fail,
  required,
  emailOf,
  cleaned,
  integer,
  audit,
  pageOf,
  normalizeGender,
  profileCompletionOf
} from '../lib/core.js';
import { strongPassword } from './auth.js';
import { jobInclude } from '../lib/jobs.js';
import { notifyCoordinatorsJobApproved } from '../lib/jobEmails.js';
import {
  ADMIN_AUDIENCES,
  announcementInclude,
  cleanupFileAsset
} from '../lib/announcements.js';
import {
  workbookResponse,
  studentHeaders,
  appliedStudentHeaders,
  applicationRow,
  applicationInclude
} from '../lib/excel.js';
import { buildInstitutionalAnalytics } from '../lib/analytics.js';
import { exportCollegesWorkbook } from '../lib/affiliated.js';
import {
  driveInclude,
  parseDrivePayload,
  notifyDriveAudience,
  exportDriveAttendanceWorkbook,
  parseOtherOpportunityPayload
} from '../lib/drives.js';

const r = Router();

const reportRows = async (where = {}) =>
  db.application.findMany({
    where: { status: 'SELECTED', ...where },
    include: applicationInclude,
    orderBy: { selectedAt: 'desc' }
  });

// ----------------------------------------------------------------------------
// 1. DASHBOARD ANALYTICS
// ----------------------------------------------------------------------------
r.get(
  '/dashboard',
  asyncRoute(async (req, res) => {
    const [
      companies,
      jobs,
      approved,
      pending,
      depts,
      allStudents,
      allApplications,
      selected
    ] = await Promise.all([
      db.company.count(),
      db.job.count(),
      db.job.count({ where: { approval: 'APPROVED' } }),
      db.job.count({ where: { approval: 'PENDING' } }),
      db.department.findMany({
        where: { active: true },
        include: { programmes: { where: { active: true } } },
        orderBy: { name: 'asc' }
      }),
      db.student.findMany({
        select: { id: true, departmentId: true, programmeId: true, passingYear: true }
      }),
      db.application.findMany({
        select: {
          studentId: true,
          status: true,
          offerStatus: true,
          selectedAt: true,
          student: {
            select: { departmentId: true, programmeId: true, passingYear: true }
          }
        }
      }),
      reportRows()
    ]);

    const unique = new Set(selected.map((a) => a.studentId));
    const analytics = buildInstitutionalAnalytics({
      departments: depts,
      students: allStudents,
      applications: allApplications
    });

    const monthly = {};
    for (const a of selected) {
      const m = a.selectedAt?.toISOString().slice(0, 7) || 'Unknown';
      monthly[m] = (monthly[m] || 0) + 1;
    }

    res.json({
      stats: {
        students: allStudents.length,
        companies,
        jobs,
        approved,
        pending,
        applications: allApplications.length,
        placed: unique.size,
        offers: selected.length,
        acceptedOffers: selected.filter((a) => a.offerStatus === 'ACCEPTED').length
      },
      byDepartment: analytics.byDepartment,
      byProgramme: analytics.byProgramme,
      byYear: analytics.byYear,
      monthly: Object.entries(monthly).map(([month, count]) => ({ month, count }))
    });
  })
);

// ----------------------------------------------------------------------------
// 2. ACADEMIC DEPARTMENTS & PROGRAMMES
// ----------------------------------------------------------------------------
r.get(
  '/departments',
  asyncRoute(async (req, res) => {
    const departments = await db.department.findMany({
      include: {
        programmes: true,
        _count: { select: { students: true } }
      },
      orderBy: { name: 'asc' }
    });
    res.json(departments);
  })
);

r.post(
  '/departments',
  asyncRoute(async (req, res) => {
    const item = await db.department.create({
      data: {
        name: required(req.body.name, 'Department'),
        code: cleaned(req.body.code, 20) || null
      }
    });

    await audit(req.user.id, 'CREATE', 'department', item.id);
    res.status(201).json(item);
  })
);

r.patch(
  '/departments/:id',
  asyncRoute(async (req, res) => {
    const item = await db.department.update({
      where: { id: req.params.id },
      data: {
        name: required(req.body.name, 'Department'),
        code: cleaned(req.body.code, 20) || null,
        active: req.body.active !== false
      }
    });

    await audit(req.user.id, 'UPDATE', 'department', item.id);
    res.json(item);
  })
);

r.delete(
  '/departments/:id',
  asyncRoute(async (req, res) => {
    const dept = await db.department.findUnique({
      where: { id: req.params.id },
      include: {
        _count: { select: { students: true } },
        coordinators: true,
        programmes: true
      }
    });
    if (!dept) fail(404, 'Department not found');

    if (dept._count.students > 0) {
      fail(
        400,
        `Cannot delete department "${dept.name}": ${dept._count.students} student(s) are currently enrolled. Please transfer or remove students first.`
      );
    }

    await db.$transaction(async (tx) => {
      // 1. Delete all coordinators and their user accounts in this department
      for (const coord of dept.coordinators) {
        await tx.studentImportBatch.deleteMany({ where: { coordinatorId: coord.id } });
        await tx.coordinator.delete({ where: { id: coord.id } });
        await tx.user.delete({ where: { id: coord.userId } });
      }

      // 2. Delete JobDepartment mappings
      await tx.jobDepartment.deleteMany({ where: { departmentId: dept.id } });

      // 3. Delete JobProgramme mappings
      const progIds = dept.programmes.map((p) => p.id);
      if (progIds.length > 0) {
        await tx.jobProgramme.deleteMany({ where: { programmeId: { in: progIds } } });
      }

      // 4. Delete programmes
      await tx.programme.deleteMany({ where: { departmentId: dept.id } });

      // 5. Delete department announcement targets and department announcements
      await tx.announcementDepartment.deleteMany({ where: { departmentId: dept.id } });
      const announcements = await tx.announcement.findMany({
        where: { departmentId: dept.id },
        select: { id: true }
      });
      const annIds = announcements.map((a) => a.id);
      if (annIds.length > 0) {
        await tx.announcementRead.deleteMany({ where: { announcementId: { in: annIds } } });
        await tx.announcement.deleteMany({ where: { id: { in: annIds } } });
      }

      // 6. Delete the department itself
      await tx.department.delete({ where: { id: dept.id } });
    });

    await audit(req.user.id, 'DELETE', 'department', dept.id, { name: dept.name });
    res.json({ message: `Department "${dept.name}" permanently deleted` });
  })
);

r.post(
  '/departments/:id/programmes',
  asyncRoute(async (req, res) => {
    const dept = await db.department.findUnique({ where: { id: req.params.id } });
    if (!dept?.active) fail(400, 'Department not active');

    const level = req.body.level;
    if (!['UG', 'PG'].includes(level)) fail(400, 'Choose UG or PG');

    const item = await db.programme.create({
      data: {
        departmentId: dept.id,
        name: required(req.body.name, 'Programme'),
        code: cleaned(req.body.code, 30) || null,
        level
      }
    });

    await audit(req.user.id, 'CREATE', 'programme', item.id);
    res.status(201).json(item);
  })
);

r.patch(
  '/programmes/:id',
  asyncRoute(async (req, res) => {
    const data = {
      name: required(req.body.name, 'Programme'),
      code: cleaned(req.body.code, 30) || null,
      active: req.body.active !== false
    };

    if (!['UG', 'PG'].includes(req.body.level)) fail(400, 'Choose UG or PG');
    data.level = req.body.level;

    const item = await db.programme.update({
      where: { id: req.params.id },
      data
    });

    res.json(item);
  })
);

r.delete(
  '/programmes/:id',
  asyncRoute(async (req, res) => {
    const prog = await db.programme.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { students: true } } }
    });
    if (!prog) fail(404, 'Programme not found');

    if (prog._count.students > 0) {
      fail(
        400,
        `Cannot delete programme "${prog.name}": ${prog._count.students} student(s) are currently enrolled.`
      );
    }

    await db.$transaction(async (tx) => {
      await tx.jobProgramme.deleteMany({ where: { programmeId: prog.id } });
      await tx.programme.delete({ where: { id: prog.id } });
    });

    await audit(req.user.id, 'DELETE', 'programme', prog.id, { name: prog.name });
    res.json({ message: `Programme "${prog.name}" permanently deleted` });
  })
);

// ----------------------------------------------------------------------------
// 3. RECRUITING COMPANIES
// ----------------------------------------------------------------------------
r.get(
  '/companies',
  asyncRoute(async (req, res) => {
    const companies = await db.company.findMany({
      include: {
        user: {
          select: { id: true, email: true, status: true }
        },
        _count: { select: { jobs: true } }
      },
      orderBy: { name: 'asc' }
    });
    res.json(companies);
  })
);

r.post(
  '/companies',
  asyncRoute(async (req, res) => {
    const email = emailOf(req.body.email);
    const name = required(req.body.name, 'Company name');
    const passwordHash = await bcrypt.hash(strongPassword(req.body.password), 12);

    const item = await db.user.create({
      data: {
        email,
        fullName: name,
        role: 'COMPANY',
        status: 'ACTIVE',
        passwordHash,
        mustChangePassword: true,
        company: { create: { name } }
      },
      include: { company: true }
    });

    await audit(req.user.id, 'CREATE', 'company', item.company.id);
    res.status(201).json({ id: item.company.id, name, email });
  })
);

r.patch(
  '/companies/:id',
  asyncRoute(async (req, res) => {
    const item = await db.company.findUnique({ where: { id: req.params.id } });
    if (!item) fail(404, 'Company not found');

    await db.$transaction(async (tx) => {
      await tx.company.update({
        where: { id: item.id },
        data: { name: required(req.body.name, 'Company name') }
      });
      if (req.body.status && ['ACTIVE', 'DISABLED'].includes(req.body.status)) {
        await tx.user.update({
          where: { id: item.userId },
          data: { status: req.body.status }
        });
      }
    });

    await audit(req.user.id, 'UPDATE', 'company', item.id);
    res.json({ message: 'Company updated' });
  })
);

r.post(
  '/companies/:id/reset-password',
  asyncRoute(async (req, res) => {
    const item = await db.company.findUnique({ where: { id: req.params.id } });
    if (!item) fail(404, 'Company not found');

    const passwordHash = await bcrypt.hash(strongPassword(req.body.password), 12);
    await db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: item.userId },
        data: { passwordHash, mustChangePassword: true, status: 'ACTIVE' }
      });
      await tx.session.deleteMany({ where: { userId: item.userId } });
    });

    await audit(req.user.id, 'RESET_PASSWORD', 'company', item.id, { name: item.name });
    res.json({
      message: `Password reset for "${item.name}"; recruiter must set a new password on next sign-in`
    });
  })
);

r.delete(
  '/companies/:id',
  asyncRoute(async (req, res) => {
    const item = await db.company.findUnique({
      where: { id: req.params.id },
      include: { jobs: { select: { id: true } } }
    });
    if (!item) fail(404, 'Company not found');

    await db.$transaction(async (tx) => {
      const jobIds = item.jobs.map((j) => j.id);
      if (jobIds.length > 0) {
        const apps = await tx.application.findMany({
          where: { jobId: { in: jobIds } },
          select: { id: true }
        });
        const appIds = apps.map((a) => a.id);
        if (appIds.length > 0) {
          await tx.applicationHistory.deleteMany({
            where: { applicationId: { in: appIds } }
          });
          await tx.application.deleteMany({
            where: { id: { in: appIds } }
          });
        }
        await tx.jobDepartment.deleteMany({ where: { jobId: { in: jobIds } } });
        await tx.jobProgramme.deleteMany({ where: { jobId: { in: jobIds } } });
        await tx.jobYear.deleteMany({ where: { jobId: { in: jobIds } } });
        await tx.placementDrive.deleteMany({ where: { companyId: item.id } });
        await tx.job.deleteMany({ where: { id: { in: jobIds } } });
      }

      await tx.fileAsset.deleteMany({
        where: { OR: [{ ownerType: 'COMPANY' }, { ownerId: item.id }] }
      });

      await tx.company.delete({ where: { id: item.id } });
      await tx.user.delete({ where: { id: item.userId } });
    });

    await audit(req.user.id, 'DELETE', 'company', item.id, { name: item.name });
    res.json({ message: `Company "${item.name}" and recruiter account permanently deleted` });
  })
);

// ----------------------------------------------------------------------------
// 4. DEPARTMENT PLACEMENT COORDINATORS
// ----------------------------------------------------------------------------
r.get(
  '/coordinators',
  asyncRoute(async (req, res) => {
    const coordinators = await db.coordinator.findMany({
      include: {
        user: {
          select: { id: true, fullName: true, email: true, status: true }
        },
        department: true
      }
    });
    res.json(coordinators);
  })
);

r.post(
  '/coordinators',
  asyncRoute(async (req, res) => {
    const department = await db.department.findUnique({
      where: { id: req.body.departmentId }
    });
    if (!department?.active) fail(400, 'Select an active department');

    const email = emailOf(req.body.email);
    const fullName = required(req.body.fullName, 'Name');
    const passwordHash = await bcrypt.hash(strongPassword(req.body.password), 12);

    const item = await db.user.create({
      data: {
        email,
        fullName,
        passwordHash,
        role: 'DEPARTMENT_COORDINATOR',
        status: 'ACTIVE',
        mustChangePassword: true,
        coordinator: { create: { departmentId: department.id } }
      },
      include: { coordinator: true }
    });

    await audit(req.user.id, 'CREATE', 'coordinator', item.coordinator.id);
    res.status(201).json({ id: item.coordinator.id, fullName, email });
  })
);

r.patch(
  '/coordinators/:id',
  asyncRoute(async (req, res) => {
    const item = await db.coordinator.findUnique({ where: { id: req.params.id } });
    if (!item) fail(404, 'Coordinator not found');

    if (!await db.department.findFirst({ where: { id: req.body.departmentId, active: true } })) {
      fail(400, 'Invalid department');
    }

    await db.$transaction(async (tx) => {
      await tx.coordinator.update({
        where: { id: item.id },
        data: { departmentId: req.body.departmentId }
      });
      await tx.user.update({
        where: { id: item.userId },
        data: {
          fullName: required(req.body.fullName, 'Name'),
          status: req.body.status === 'DISABLED' ? 'DISABLED' : 'ACTIVE'
        }
      });
    });

    await audit(req.user.id, 'UPDATE', 'coordinator', item.id);
    res.json({ message: 'Coordinator updated' });
  })
);

r.delete(
  '/coordinators/:id',
  asyncRoute(async (req, res) => {
    const item = await db.coordinator.findUnique({
      where: { id: req.params.id },
      include: { user: true }
    });
    if (!item) fail(404, 'Coordinator not found');

    await db.$transaction(async (tx) => {
      await tx.studentImportBatch.deleteMany({ where: { coordinatorId: item.id } });
      await tx.coordinator.delete({ where: { id: item.id } });
      await tx.user.delete({ where: { id: item.userId } });
    });

    await audit(req.user.id, 'DELETE', 'coordinator', item.id, {
      name: item.user?.fullName
    });
    res.json({ message: `Coordinator "${item.user?.fullName}" permanently deleted` });
  })
);

// ----------------------------------------------------------------------------
// 5. JOB APPROVALS & REVIEWS
// ----------------------------------------------------------------------------
r.get(
  '/jobs',
  asyncRoute(async (req, res) => {
    const jobs = await db.job.findMany({
      include: jobInclude,
      orderBy: { createdAt: 'desc' }
    });
    res.json(jobs);
  })
);

r.patch(
  '/jobs/:id/review',
  asyncRoute(async (req, res) => {
    const approval = req.body.approval;
    if (!['APPROVED', 'REJECTED'].includes(approval)) {
      fail(400, 'Choose APPROVED or REJECTED');
    }

    const job = await db.job.findUnique({
      where: { id: req.params.id },
      include: {
        company: true,
        departments: true,
        programmes: true,
        years: true
      }
    });
    if (!job) fail(404, 'Job not found');
    if (job.approval !== 'PENDING') fail(409, 'Only pending jobs can be reviewed');

    const rejectionReason =
      approval === 'REJECTED' ? required(req.body.reason, 'Rejection reason', 1000) : null;

    const updated = await db.job.update({
      where: { id: job.id },
      data: {
        approval,
        rejectionReason,
        reviewedBy: req.user.id,
        reviewedAt: new Date()
      }
    });

    await db.notification.create({
      data: {
        userId: job.company.userId,
        message: `Job "${job.title}" ${approval.toLowerCase()}${rejectionReason ? `: ${rejectionReason}` : ''}`.slice(0, 500)
      }
    });

    await audit(req.user.id, 'REVIEW_JOB', 'job', job.id, { approval });
    if (approval === 'APPROVED') {
      await notifyCoordinatorsJobApproved(job);
    }
    res.json(updated);
  })
);

r.delete(
  '/jobs/:id',
  asyncRoute(async (req, res) => {
    const job = await db.job.findUnique({
      where: { id: req.params.id },
      select: { id: true, title: true }
    });
    if (!job) fail(404, 'Job not found');

    await db.$transaction(async (tx) => {
      const apps = await tx.application.findMany({
        where: { jobId: job.id },
        select: { id: true }
      });
      if (apps.length > 0) {
        const appIds = apps.map((a) => a.id);
        await tx.applicationHistory.deleteMany({
          where: { applicationId: { in: appIds } }
        });
        await tx.application.deleteMany({
          where: { id: { in: appIds } }
        });
      }
      await tx.jobDepartment.deleteMany({ where: { jobId: job.id } });
      await tx.jobProgramme.deleteMany({ where: { jobId: job.id } });
      await tx.jobYear.deleteMany({ where: { jobId: job.id } });
      await tx.placementDrive.deleteMany({ where: { jobId: job.id } });
      await tx.job.delete({ where: { id: job.id } });
    });

    await audit(req.user.id, 'DELETE', 'job', job.id, { title: job.title });
    res.json({ message: `Job "${job.title}" permanently deleted` });
  })
);

// ----------------------------------------------------------------------------
// 5.5. UNIVERSITY-WIDE STUDENT DIRECTORY & PROFILES
// ----------------------------------------------------------------------------
const adminStudentInclude = {
  user: {
    select: {
      id: true,
      fullName: true,
      email: true,
      status: true,
      role: true
    }
  },
  department: true,
  programme: true,
  education: {
    orderBy: { passingYear: 'desc' }
  },
  backlogs: {
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }]
  },
  skills: true,
  projects: true,
  internships: true,
  experiences: true,
  certificates: true,
  resumes: {
    orderBy: { createdAt: 'desc' }
  },
  _count: {
    select: { applications: true }
  }
};

const studentDirectoryHeaders = [
  ['registrationNo', 'Registration Number', 24],
  ['name', 'Student Name', 28],
  ['email', 'Email Address', 32],
  ['phone', 'Phone Number', 18],
  ['gender', 'Gender', 14],
  ['department', 'Department', 26],
  ['programme', 'Programme', 28],
  ['year', 'Passing Year', 16],
  ['activeBacklogs', 'Active Backlogs', 16],
  ['profileCompletion', 'Profile Completion (%)', 22],
  ['status', 'Account Status', 16],
  ['applicationsCount', 'Total Applications', 18]
];

r.get(
  '/students',
  asyncRoute(async (req, res) => {
    const where = {};
    if (req.query.departmentId && req.query.departmentId !== 'ALL') {
      where.departmentId = req.query.departmentId;
    }
    if (req.query.programmeId && req.query.programmeId !== 'ALL') {
      where.programmeId = req.query.programmeId;
    }
    if (req.query.passingYear && req.query.passingYear !== 'ALL') {
      where.passingYear = integer(req.query.passingYear, 'Passing Year');
    }

    const students = await db.student.findMany({
      where,
      include: adminStudentInclude,
      orderBy: { registrationNo: 'asc' }
    });

    res.json(
      students.map((s) => ({
        ...s,
        profileCompletion: profileCompletionOf(s)
      }))
    );
  })
);

r.get(
  '/students/export',
  asyncRoute(async (req, res) => {
    const where = {};
    if (req.query.departmentId && req.query.departmentId !== 'ALL') {
      where.departmentId = req.query.departmentId;
    }
    if (req.query.programmeId && req.query.programmeId !== 'ALL') {
      where.programmeId = req.query.programmeId;
    }
    if (req.query.passingYear && req.query.passingYear !== 'ALL') {
      where.passingYear = integer(req.query.passingYear, 'Passing Year');
    }

    const students = await db.student.findMany({
      where,
      include: adminStudentInclude,
      orderBy: { registrationNo: 'asc' }
    });

    const rows = students.map((s) => ({
      registrationNo: s.registrationNo,
      name: s.user?.fullName || '',
      email: s.user?.email || '',
      phone: s.phone || '',
      gender: s.gender || '',
      department: s.department?.name || '',
      programme: s.programme?.name || '',
      year: s.passingYear || '',
      activeBacklogs: (s.backlogs || []).filter((b) => b.status === 'ACTIVE').length,
      profileCompletion: profileCompletionOf(s),
      status: s.user?.status || 'ACTIVE',
      applicationsCount: s._count?.applications || 0
    }));

    await workbookResponse(
      res,
      'periyar_university_students_directory',
      studentDirectoryHeaders,
      rows
    );
  })
);

r.get(
  '/students/:id',
  asyncRoute(async (req, res) => {
    const student = await db.student.findUnique({
      where: { id: req.params.id },
      include: adminStudentInclude
    });
    if (!student) fail(404, 'Student not found');
    res.json(student);
  })
);

r.patch(
  '/students/:id',
  asyncRoute(async (req, res) => {
    const student = await db.student.findUnique({ where: { id: req.params.id } });
    if (!student) fail(404, 'Student not found');

    const nextGender =
      req.body.gender !== undefined ? normalizeGender(req.body.gender) : undefined;
    const updated = await db.student.update({
      where: { id: student.id },
      data: {
        ...(nextGender !== undefined ? { gender: nextGender } : {})
      }
    });

    await audit(req.user.id, 'UPDATE', 'student', student.id, { gender: updated.gender });
    res.json(updated);
  })
);

r.post(
  '/students/:id/reset-password',
  asyncRoute(async (req, res) => {
    const student = await db.student.findUnique({
      where: { id: req.params.id },
      include: { user: true }
    });
    if (!student) fail(404, 'Student not found');

    const newPassword = student.registrationNo;
    const hash = await bcrypt.hash(newPassword, 10);
    await db.user.update({
      where: { id: student.userId },
      data: { passwordHash: hash }
    });

    await audit(req.user.id, 'RESET_PASSWORD', 'student', student.id, {
      regNo: student.registrationNo
    });

    res.json({
      message: `Password reset successfully to registration number "${student.registrationNo}"`
    });
  })
);

r.delete(
  '/students/:id',
  asyncRoute(async (req, res) => {
    const student = await db.student.findUnique({
      where: { id: req.params.id },
      include: { user: true }
    });
    if (!student) fail(404, 'Student not found');

    await db.$transaction(async (tx) => {
      const apps = await tx.application.findMany({
        where: { studentId: student.id },
        select: { id: true }
      });
      if (apps.length) {
        await tx.applicationHistory.deleteMany({
          where: { applicationId: { in: apps.map((a) => a.id) } }
        });
        await tx.application.deleteMany({
          where: { id: { in: apps.map((a) => a.id) } }
        });
      }
      await tx.education.deleteMany({ where: { studentId: student.id } });
      await tx.studentBacklog.deleteMany({ where: { studentId: student.id } });
      await tx.studentSkill.deleteMany({ where: { studentId: student.id } });
      await tx.studentProject.deleteMany({ where: { studentId: student.id } });
      await tx.internship.deleteMany({ where: { studentId: student.id } });
      await tx.experience.deleteMany({ where: { studentId: student.id } });
      await tx.certificate.deleteMany({ where: { studentId: student.id } });
      await tx.resume.deleteMany({ where: { studentId: student.id } });
      await tx.driveAttendance.deleteMany({ where: { studentId: student.id } });
      await tx.fileAsset.deleteMany({
        where: { OR: [{ ownerType: 'STUDENT' }, { ownerId: student.id }] }
      });
      await tx.student.delete({ where: { id: student.id } });
      await tx.user.delete({ where: { id: student.userId } });
    });

    await audit(req.user.id, 'DELETE', 'student', student.id, {
      regNo: student.registrationNo
    });
    res.json({ message: `Student "${student.registrationNo}" permanently deleted` });
  })
);

// ----------------------------------------------------------------------------
// 6. REPORTS & EXPORTS
// ----------------------------------------------------------------------------
r.get(
  '/reports',
  asyncRoute(async (req, res) => {
    const departmentId = req.query.departmentId;
    const programmeId = req.query.programmeId;
    const year = req.query.year;

    const where = {};
    if (departmentId) where.student = { ...(where.student || {}), departmentId };
    if (programmeId) where.student = { ...(where.student || {}), programmeId };
    if (year) where.student = { ...(where.student || {}), passingYear: integer(year, 'Year') };

    const [departments, allStudents, allApplications, selected] = await Promise.all([
      db.department.findMany({
        where: { active: true },
        include: { programmes: { where: { active: true } } },
        orderBy: { name: 'asc' }
      }),
      db.student.findMany({
        select: { id: true, departmentId: true, programmeId: true, passingYear: true }
      }),
      db.application.findMany({
        select: {
          studentId: true,
          status: true,
          offerStatus: true,
          student: {
            select: { departmentId: true, programmeId: true, passingYear: true }
          }
        }
      }),
      reportRows(where)
    ]);

    const analytics = buildInstitutionalAnalytics({
      departments,
      students: allStudents,
      applications: allApplications
    });

    res.json({
      departments: analytics.byDepartment,
      byDepartment: analytics.byDepartment,
      byProgramme: analytics.byProgramme,
      byYear: analytics.byYear,
      uniquePlaced: new Set(selected.map((a) => a.studentId)).size,
      selectedOffers: selected.length,
      acceptedOffers: selected.filter((a) => a.offerStatus === 'ACCEPTED').length,
      rows: selected.map((a) => ({
        ...applicationRow(a),
        id: a.id,
        selectedAt: a.selectedAt,
        offerStatus: a.offerStatus || 'PENDING',
        offerLetterFileId: a.offerLetterFileId || null,
        offerLetterName: a.offerLetterName || null
      }))
    });
  })
);

r.get(
  '/reports/export',
  asyncRoute(async (req, res) => {
    const where = {};
    if (req.query.departmentId || req.query.programmeId || req.query.year) {
      where.student = {
        ...(req.query.departmentId ? { departmentId: String(req.query.departmentId) } : {}),
        ...(req.query.programmeId ? { programmeId: String(req.query.programmeId) } : {}),
        ...(req.query.year ? { passingYear: integer(req.query.year) } : {})
      };
    }

    const rows = (await reportRows(where)).map(applicationRow);

    await audit(req.user.id, 'EXPORT', 'placement-report', null, { records: rows.length });
    await workbookResponse(res, 'university_placement_report', studentHeaders, rows);
  })
);

// ----------------------------------------------------------------------------
// 7. PLACEMENT ADMIN ANNOUNCEMENTS (FULL TARGETING + PDF/IMAGE ATTACHMENTS)
// ----------------------------------------------------------------------------
async function validateAdminAnnouncementPayload(body) {
  const title = required(body.title, 'Title');
  const messageBody = required(body.body, 'Message', 10000);
  const published = body.published !== false;

  const audience = body.audience || 'COORDINATORS';
  if (!ADMIN_AUDIENCES.includes(audience)) {
    fail(400, 'Choose audience: COORDINATORS, STUDENTS, or BOTH');
  }

  let departmentIds = [];
  if (Array.isArray(body.departmentIds)) {
    departmentIds = [...new Set(body.departmentIds.map((id) => String(id).trim()).filter(Boolean))];
  }

  if (departmentIds.length > 0) {
    const validDepts = await db.department.findMany({
      where: { id: { in: departmentIds } },
      select: { id: true }
    });
    if (validDepts.length !== departmentIds.length) {
      fail(400, 'One or more selected departments are invalid');
    }
  }

  let attachment = {
    attachmentFileId: null,
    attachmentName: null,
    attachmentMime: null
  };

  if (body.attachmentFileId) {
    const file = await db.fileAsset.findFirst({
      where: { id: String(body.attachmentFileId), purpose: 'announcement' }
    });
    if (!file) fail(400, 'Attached file not found or invalid');
    attachment = {
      attachmentFileId: file.id,
      attachmentName: file.originalName,
      attachmentMime: file.mimeType
    };
  }

  return { title, body: messageBody, published, audience, departmentIds, attachment };
}

r.get(
  '/announcements',
  asyncRoute(async (req, res) => {
    const announcements = await db.announcement.findMany({
      where: { audience: { in: ADMIN_AUDIENCES } },
      include: {
        ...announcementInclude,
        _count: { select: { reads: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(announcements);
  })
);

r.post(
  '/announcements',
  asyncRoute(async (req, res) => {
    const input = await validateAdminAnnouncementPayload(req.body);

    const item = await db.announcement.create({
      data: {
        authorUserId: req.user.id,
        audience: input.audience,
        title: input.title,
        body: input.body,
        published: input.published,
        ...input.attachment,
        ...(input.departmentIds.length > 0
          ? {
            targetDepartments: {
              create: input.departmentIds.map((departmentId) => ({ departmentId }))
            }
          }
          : {})
      },
      include: {
        ...announcementInclude,
        _count: { select: { reads: true } }
      }
    });

    await audit(req.user.id, 'CREATE', 'announcement', item.id, {
      audience: item.audience,
      departments: input.departmentIds.length || 'ALL'
    });
    res.status(201).json(item);
  })
);

r.patch(
  '/announcements/:id',
  asyncRoute(async (req, res) => {
    const item = await db.announcement.findFirst({
      where: { id: req.params.id, audience: { in: ADMIN_AUDIENCES } }
    });
    if (!item) fail(404, 'Announcement not found');

    const input = await validateAdminAnnouncementPayload(req.body);
    const oldFileId =
      item.attachmentFileId && item.attachmentFileId !== input.attachment.attachmentFileId
        ? item.attachmentFileId
        : null;

    const updated = await db.$transaction(async (tx) => {
      await tx.announcementDepartment.deleteMany({
        where: { announcementId: item.id }
      });

      return tx.announcement.update({
        where: { id: item.id },
        data: {
          audience: input.audience,
          title: input.title,
          body: input.body,
          published: input.published,
          ...input.attachment,
          ...(input.departmentIds.length > 0
            ? {
              targetDepartments: {
                create: input.departmentIds.map((departmentId) => ({ departmentId }))
              }
            }
            : {})
        },
        include: {
          ...announcementInclude,
          _count: { select: { reads: true } }
        }
      });
    });

    if (oldFileId) {
      await cleanupFileAsset(oldFileId);
    }

    await audit(req.user.id, 'UPDATE', 'announcement', item.id, {
      audience: updated.audience,
      departments: input.departmentIds.length || 'ALL'
    });
    res.json(updated);
  })
);

r.delete(
  '/announcements/:id',
  asyncRoute(async (req, res) => {
    const item = await db.announcement.findFirst({
      where: { id: req.params.id, audience: { in: ADMIN_AUDIENCES } }
    });
    if (!item) fail(404, 'Announcement not found');

    const oldFileId = item.attachmentFileId;
    await db.announcement.delete({ where: { id: item.id } });
    if (oldFileId) {
      await cleanupFileAsset(oldFileId);
    }

    await audit(req.user.id, 'DELETE', 'announcement', item.id);
    res.json({ message: 'Announcement deleted' });
  })
);

// ----------------------------------------------------------------------------
// 10. AFFILIATED COLLEGES & EXTERNAL PLACEMENT MONITORING
// ----------------------------------------------------------------------------
r.get(
  '/affiliated-colleges',
  asyncRoute(async (req, res) => {
    const items = await db.affiliatedCollege.findMany({
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            status: true,
            mustChangePassword: true,
            createdAt: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const totalStudents = items.reduce((sum, c) => sum + (c.totalStudents || 0), 0);
    const totalPlaced = items.reduce((sum, c) => sum + (c.placedStudents || 0), 0);
    const reportingColleges = items.filter(
      (c) => (c.totalStudents || 0) > 0 || (c.placedStudents || 0) > 0
    ).length;

    res.json({
      items,
      stats: {
        totalColleges: items.length,
        reportingColleges,
        totalStudents,
        totalPlaced
      }
    });
  })
);

r.get(
  '/affiliated-colleges/export',
  asyncRoute(async (req, res) => {
    const items = await db.affiliatedCollege.findMany({
      include: {
        user: { select: { email: true, status: true } }
      },
      orderBy: { name: 'asc' }
    });

    await exportCollegesWorkbook(res, 'Affiliated_Colleges_Placement_Counts', items);
  })
);

r.post(
  '/affiliated-colleges',
  asyncRoute(async (req, res) => {
    const name = required(req.body.name, 'College Name', 191);
    const email = emailOf(req.body.email);
    const passwordHash = await bcrypt.hash(strongPassword(req.body.password), 12);

    const existing = await db.user.findUnique({ where: { email } });
    if (existing) fail(409, 'A login account with this email already exists');

    const user = await db.user.create({
      data: {
        email,
        fullName: name,
        passwordHash,
        role: 'AFFILIATED_COLLEGE',
        status: 'ACTIVE',
        mustChangePassword: true,
        affiliatedCollege: {
          create: {
            name,
            code: cleaned(req.body.code, 60) || null,
            city: cleaned(req.body.city, 120) || null,
            phone: cleaned(req.body.phone, 40) || null
          }
        }
      },
      include: { affiliatedCollege: true }
    });

    await audit(req.user.id, 'CREATE', 'affiliatedCollege', user.affiliatedCollege.id, {
      name,
      email
    });
    res.status(201).json({
      id: user.affiliatedCollege.id,
      name,
      email
    });
  })
);

r.patch(
  '/affiliated-colleges/:id',
  asyncRoute(async (req, res) => {
    const item = await db.affiliatedCollege.findUnique({
      where: { id: req.params.id },
      include: { user: true }
    });
    if (!item) fail(404, 'Affiliated college not found');

    const name = required(req.body.name, 'College Name', 191);
    const email = emailOf(req.body.email ?? item.user?.email);
    const status = req.body.status === 'DISABLED' ? 'DISABLED' : 'ACTIVE';

    if (email !== item.user?.email) {
      const conflict = await db.user.findUnique({ where: { email } });
      if (conflict) fail(409, 'Another account already uses this email');
    }

    await db.$transaction(async (tx) => {
      await tx.affiliatedCollege.update({
        where: { id: item.id },
        data: {
          name,
          code: cleaned(req.body.code, 60) || null,
          city: cleaned(req.body.city, 120) || null,
          phone: cleaned(req.body.phone, 40) || null
        }
      });
      await tx.user.update({
        where: { id: item.userId },
        data: { fullName: name, email, status }
      });
      if (status === 'DISABLED') {
        await tx.session.deleteMany({ where: { userId: item.userId } });
      }
    });

    await audit(req.user.id, 'UPDATE', 'affiliatedCollege', item.id, { name, email, status });
    res.json({ message: 'Affiliated college updated' });
  })
);

r.post(
  '/affiliated-colleges/:id/reset-password',
  asyncRoute(async (req, res) => {
    const item = await db.affiliatedCollege.findUnique({
      where: { id: req.params.id }
    });
    if (!item) fail(404, 'Affiliated college not found');

    const passwordHash = await bcrypt.hash(strongPassword(req.body.password), 12);
    await db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: item.userId },
        data: { passwordHash, mustChangePassword: true, status: 'ACTIVE' }
      });
      await tx.session.deleteMany({ where: { userId: item.userId } });
    });

    await audit(req.user.id, 'RESET_PASSWORD', 'affiliatedCollege', item.id);
    res.json({ message: 'College password reset; college will set a new password on next login' });
  })
);

r.delete(
  '/affiliated-colleges/:id',
  asyncRoute(async (req, res) => {
    const item = await db.affiliatedCollege.findUnique({
      where: { id: req.params.id },
      include: { user: { select: { email: true } } }
    });
    if (!item) fail(404, 'Affiliated college not found');

    await db.$transaction(async (tx) => {
      await tx.session.deleteMany({ where: { userId: item.userId } });
      await tx.activationToken.deleteMany({ where: { userId: item.userId } });
      await tx.resetToken.deleteMany({ where: { userId: item.userId } });
      await tx.notification.deleteMany({ where: { userId: item.userId } });
      await tx.announcementRead.deleteMany({ where: { userId: item.userId } });
      await tx.affiliatedCollege.delete({ where: { id: item.id } });
      await tx.user.delete({ where: { id: item.userId } });
    });

    await audit(req.user.id, 'DELETE', 'affiliatedCollege', item.id, {
      name: item.name,
      email: item.user?.email
    });
    res.json({ message: `Affiliated college "${item.name}" and its login removed` });
  })
);

// ----------------------------------------------------------------------------
// 11. PLACEMENT DRIVES & ADMIN MANUAL ATTENDANCE (DRIVE ATTEND)
// ----------------------------------------------------------------------------
const attendanceRowsForDrive = async (drive) => {
  const [attendances, apps] = await Promise.all([
    db.driveAttendance.findMany({
      where: { driveId: drive.id },
      include: {
        student: {
          include: {
            user: { select: { fullName: true, email: true, status: true } },
            department: true,
            programme: true
          }
        }
      },
      orderBy: { attendedAt: 'desc' }
    }),
    db.application.findMany({
      where: { jobId: drive.jobId },
      select: { studentId: true, status: true }
    })
  ]);

  const appMap = new Map(apps.map((a) => [a.studentId, a.status]));
  return attendances.map((a) => ({
    ...a,
    applied: appMap.has(a.studentId),
    applicationStatus: appMap.get(a.studentId) || null
  }));
};

r.get(
  '/drives',
  asyncRoute(async (req, res) => {
    const drives = await db.placementDrive.findMany({
      include: driveInclude,
      orderBy: [{ driveDate: 'desc' }, { createdAt: 'desc' }]
    });
    res.json(drives);
  })
);

r.get(
  '/drives/jobs',
  asyncRoute(async (req, res) => {
    const jobs = await db.job.findMany({
      where: { approval: 'APPROVED', archived: false },
      include: {
        ...jobInclude,
        departments: { include: { department: true } },
        programmes: { include: { programme: true } },
        _count: { select: { applications: true, drives: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(jobs);
  })
);

r.post(
  '/jobs/:jobId/drives',
  asyncRoute(async (req, res) => {
    const job = await db.job.findUnique({
      where: { id: req.params.jobId },
      include: {
        company: { select: { id: true, name: true } },
        departments: { include: { department: true } },
        programmes: { include: { programme: true } },
        years: true
      }
    });

    if (!job) fail(404, 'Job not found');
    if (job.archived) fail(409, 'Archived jobs cannot schedule a placement drive');
    if (job.approval !== 'APPROVED') {
      fail(409, 'Only admin-approved jobs can schedule a placement drive');
    }

    const data = parseDrivePayload(req.body, `${job.company.name} — ${job.title} Drive`);
    const drive = await db.placementDrive.create({
      data: {
        jobId: job.id,
        companyId: job.companyId,
        title: data.title,
        driveDate: data.driveDate,
        venue: data.venue,
        notes: data.notes,
        status: 'SCHEDULED'
      },
      include: driveInclude
    });

    const notifyStats = await notifyDriveAudience(job, drive, job.company.name, 'SCHEDULED');

    await audit(req.user.id, 'CREATE_DRIVE', 'placementDrive', drive.id, {
      jobId: job.id,
      companyId: job.companyId,
      notified: notifyStats.totalNotified
    });

    res.status(201).json({
      message: `Placement drive scheduled! Notifications sent to ${notifyStats.totalNotified} recipients (${notifyStats.students} students, ${notifyStats.coordinators} coordinators, ${notifyStats.admins} admins).`,
      drive,
      notifyStats
    });
  })
);

r.patch(
  '/drives/:id',
  asyncRoute(async (req, res) => {
    const existing = await db.placementDrive.findUnique({
      where: { id: req.params.id },
      include: {
        job: {
          include: {
            company: { select: { name: true } },
            departments: { include: { department: true } },
            programmes: { include: { programme: true } },
            years: true
          }
        }
      }
    });
    if (!existing) fail(404, 'Placement drive not found');

    const data = parseDrivePayload(req.body, existing.title);
    const updated = await db.placementDrive.update({
      where: { id: existing.id },
      data,
      include: driveInclude
    });

    const action = data.status === 'CANCELLED' ? 'CANCELLED' : 'UPDATED';
    await notifyDriveAudience(existing.job, updated, existing.job.company.name, action);

    await audit(req.user.id, 'UPDATE_DRIVE', 'placementDrive', updated.id, { status: data.status });
    res.json({
      message: 'Placement drive updated and notifications sent',
      drive: updated
    });
  })
);

r.delete(
  '/drives/:id',
  asyncRoute(async (req, res) => {
    const existing = await db.placementDrive.findUnique({
      where: { id: req.params.id }
    });
    if (!existing) fail(404, 'Placement drive not found');

    await db.placementDrive.delete({ where: { id: existing.id } });
    await audit(req.user.id, 'DELETE_DRIVE', 'placementDrive', existing.id, {
      title: existing.title
    });
    res.json({ message: 'Placement drive removed' });
  })
);

r.get(
  '/drives/:id',
  asyncRoute(async (req, res) => {
    const drive = await db.placementDrive.findUnique({
      where: { id: req.params.id },
      include: driveInclude
    });
    if (!drive) fail(404, 'Placement drive not found');

    const attendances = await attendanceRowsForDrive(drive);
    res.json({ drive, attendances });
  })
);

r.get(
  '/drives/:id/search-student',
  asyncRoute(async (req, res) => {
    const drive = await db.placementDrive.findUnique({
      where: { id: req.params.id },
      include: {
        job: {
          include: {
            departments: true,
            programmes: true,
            years: true
          }
        }
      }
    });
    if (!drive) fail(404, 'Placement drive not found');

    const q = cleaned(req.query.q, 80);
    if (!q) {
      res.json([]);
      return;
    }

    const students = await db.student.findMany({
      where: {
        OR: [
          { registrationNo: { contains: q } },
          { user: { fullName: { contains: q } } }
        ]
      },
      include: {
        user: { select: { fullName: true, email: true, status: true } },
        department: true,
        programme: true
      },
      take: 15,
      orderBy: { registrationNo: 'asc' }
    });

    if (students.length === 0) {
      res.json([]);
      return;
    }

    const studentIds = students.map((s) => s.id);
    const [existingAtt, existingApps] = await Promise.all([
      db.driveAttendance.findMany({
        where: { driveId: drive.id, studentId: { in: studentIds } },
        select: { studentId: true, attendedAt: true }
      }),
      db.application.findMany({
        where: { jobId: drive.jobId, studentId: { in: studentIds } },
        select: { studentId: true, status: true }
      })
    ]);

    const attMap = new Map(existingAtt.map((a) => [a.studentId, a.attendedAt]));
    const appMap = new Map(existingApps.map((a) => [a.studentId, a.status]));
    const lowerQ = q.toLowerCase();

    const deptIds = new Set((drive.job?.departments || []).map((d) => d.departmentId));
    const progIds = new Set((drive.job?.programmes || []).map((p) => p.programmeId));
    const years = new Set((drive.job?.years || []).map((y) => y.year));

    const results = students
      .map((s) => {
        const eligible =
          (deptIds.size === 0 || deptIds.has(s.departmentId)) &&
          (progIds.size === 0 || progIds.has(s.programmeId)) &&
          (years.size === 0 || years.has(s.passingYear));
        return {
          ...s,
          alreadyAttended: attMap.has(s.id),
          attendedAt: attMap.get(s.id) || null,
          applied: appMap.has(s.id),
          applicationStatus: appMap.get(s.id) || null,
          eligible
        };
      })
      .sort((a, b) => {
        const aExact = a.registrationNo.toLowerCase() === lowerQ ? 0 : 1;
        const bExact = b.registrationNo.toLowerCase() === lowerQ ? 0 : 1;
        if (aExact !== bExact) return aExact - bExact;
        const aStarts = a.registrationNo.toLowerCase().startsWith(lowerQ) ? 0 : 1;
        const bStarts = b.registrationNo.toLowerCase().startsWith(lowerQ) ? 0 : 1;
        if (aStarts !== bStarts) return aStarts - bStarts;
        return a.registrationNo.localeCompare(b.registrationNo);
      });

    res.json(results);
  })
);

r.post(
  '/drives/:id/attend',
  asyncRoute(async (req, res) => {
    const drive = await db.placementDrive.findUnique({
      where: { id: req.params.id },
      include: { company: { select: { name: true } }, job: { select: { title: true } } }
    });
    if (!drive) fail(404, 'Placement drive not found');
    if (drive.status === 'CANCELLED') {
      fail(409, 'Cannot mark attendance for a cancelled drive');
    }

    const studentId = cleaned(req.body.studentId, 36);
    const regNo = cleaned(req.body.registrationNo, 50);

    if (!studentId && !regNo) {
      fail(400, 'Select a student or enter registration number');
    }

    const student = studentId
      ? await db.student.findUnique({
          where: { id: studentId },
          include: { user: { select: { fullName: true } } }
        })
      : await db.student.findUnique({
          where: { registrationNo: regNo },
          include: { user: { select: { fullName: true } } }
        });

    if (!student) fail(404, 'Student not found');

    const existing = await db.driveAttendance.findUnique({
      where: { driveId_studentId: { driveId: drive.id, studentId: student.id } }
    });
    if (existing) {
      fail(409, `${student.user?.fullName || student.registrationNo} is already marked as Attended`);
    }

    const created = await db.driveAttendance.create({
      data: {
        driveId: drive.id,
        studentId: student.id,
        markedByUserId: req.user.id,
        notes: cleaned(req.body.notes, 500) || null
      }
    });

    await audit(req.user.id, 'MARK_DRIVE_ATTEND', 'placementDrive', drive.id, {
      studentId: student.id,
      registrationNo: student.registrationNo
    });

    res.status(201).json({
      message: `${student.user?.fullName || 'Student'} (${student.registrationNo}) marked as Attended`,
      attendance: created
    });
  })
);

r.delete(
  '/drives/:id/attend/:studentId',
  asyncRoute(async (req, res) => {
    const existing = await db.driveAttendance.findUnique({
      where: {
        driveId_studentId: {
          driveId: req.params.id,
          studentId: req.params.studentId
        }
      },
      include: {
        student: { select: { registrationNo: true, user: { select: { fullName: true } } } }
      }
    });
    if (!existing) fail(404, 'Attendance record not found');

    await db.driveAttendance.delete({ where: { id: existing.id } });
    await audit(req.user.id, 'REMOVE_DRIVE_ATTEND', 'placementDrive', req.params.id, {
      studentId: req.params.studentId,
      registrationNo: existing.student?.registrationNo
    });

    res.json({
      message: `Removed "${existing.student?.user?.fullName || existing.student?.registrationNo}" from drive attendance`
    });
  })
);

r.get(
  '/drives/:id/attend/export',
  asyncRoute(async (req, res) => {
    const drive = await db.placementDrive.findUnique({
      where: { id: req.params.id },
      include: driveInclude
    });
    if (!drive) fail(404, 'Placement drive not found');

    const rows = await attendanceRowsForDrive(drive);
    await exportDriveAttendanceWorkbook(res, drive, rows);
  })
);

// ----------------------------------------------------------------------------
// 12. OTHER JOB OPPORTUNITIES (ADMIN POSTED -> PUBLIC HOME PAGE SHOWCASE)
// ----------------------------------------------------------------------------
r.get(
  '/other-opportunities',
  asyncRoute(async (req, res) => {
    const items = await db.otherOpportunity.findMany({
      orderBy: { createdAt: 'desc' }
    });
    res.json(items);
  })
);

r.post(
  '/other-opportunities',
  asyncRoute(async (req, res) => {
    const data = parseOtherOpportunityPayload(req.body);
    if (data.attachmentFileId) {
      const f = await db.fileAsset.findFirst({
        where: { id: data.attachmentFileId, purpose: 'other_opportunity' }
      });
      if (!f) fail(400, 'Uploaded attachment not found');
    }

    const created = await db.otherOpportunity.create({ data });

    await audit(req.user.id, 'CREATE', 'otherOpportunity', created.id, {
      title: created.title,
      organization: created.organization
    });
    res.status(201).json({
      message: `Job opportunity "${created.title}" published`,
      item: created
    });
  })
);

r.patch(
  '/other-opportunities/:id',
  asyncRoute(async (req, res) => {
    const existing = await db.otherOpportunity.findUnique({
      where: { id: req.params.id }
    });
    if (!existing) fail(404, 'Job opportunity not found');

    const data = parseOtherOpportunityPayload({ ...existing, ...req.body });
    if (data.attachmentFileId && data.attachmentFileId !== existing.attachmentFileId) {
      const f = await db.fileAsset.findFirst({
        where: { id: data.attachmentFileId, purpose: 'other_opportunity' }
      });
      if (!f) fail(400, 'Uploaded attachment not found');
    }

    const updated = await db.otherOpportunity.update({
      where: { id: existing.id },
      data
    });

    if (existing.attachmentFileId && existing.attachmentFileId !== updated.attachmentFileId) {
      await cleanupFileAsset(existing.attachmentFileId);
    }

    await audit(req.user.id, 'UPDATE', 'otherOpportunity', updated.id, {
      title: updated.title,
      active: updated.active
    });
    res.json({
      message: 'Job opportunity updated',
      item: updated
    });
  })
);

r.delete(
  '/other-opportunities/:id',
  asyncRoute(async (req, res) => {
    const existing = await db.otherOpportunity.findUnique({
      where: { id: req.params.id }
    });
    if (!existing) fail(404, 'Job opportunity not found');

    await db.otherOpportunity.delete({ where: { id: existing.id } });
    if (existing.attachmentFileId) {
      await cleanupFileAsset(existing.attachmentFileId);
    }

    await audit(req.user.id, 'DELETE', 'otherOpportunity', existing.id, {
      title: existing.title
    });
    res.json({ message: `Removed job opportunity "${existing.title}"` });
  })
);

// ----------------------------------------------------------------------------
// 13. APPLIED STUDENTS PER APPROVED JOB & EXCEL EXPORT
// ----------------------------------------------------------------------------
r.get(
  '/applied-students/jobs',
  asyncRoute(async (req, res) => {
    const [jobs, statusGroups] = await Promise.all([
      db.job.findMany({
        where: { approval: 'APPROVED' },
        include: jobInclude,
        orderBy: { createdAt: 'desc' }
      }),
      db.application.groupBy({
        by: ['jobId', 'status'],
        where: { job: { approval: 'APPROVED' } },
        _count: { _all: true }
      })
    ]);

    const countsMap = new Map();
    for (const g of statusGroups) {
      const entry = countsMap.get(g.jobId) || {
        total: 0,
        applied: 0,
        shortlisted: 0,
        selected: 0,
        rejected: 0
      };
      const n = g._count._all;
      entry.total += n;
      if (g.status === 'APPLIED') entry.applied += n;
      else if (g.status === 'SHORTLISTED') entry.shortlisted += n;
      else if (g.status === 'SELECTED') entry.selected += n;
      else if (g.status === 'REJECTED') entry.rejected += n;
      countsMap.set(g.jobId, entry);
    }

    res.json(
      jobs.map((j) => ({
        ...j,
        counts: countsMap.get(j.id) || {
          total: 0,
          applied: 0,
          shortlisted: 0,
          selected: 0,
          rejected: 0
        }
      }))
    );
  })
);

r.get(
  '/applied-students/jobs/:jobId',
  asyncRoute(async (req, res) => {
    const job = await db.job.findFirst({
      where: { id: req.params.jobId, approval: 'APPROVED' },
      include: jobInclude
    });
    if (!job) fail(404, 'Approved job not found');

    const applications = await db.application.findMany({
      where: { jobId: job.id },
      include: {
        history: { orderBy: { createdAt: 'asc' } },
        student: { include: adminStudentInclude }
      },
      orderBy: { createdAt: 'desc' }
    });

    const counts = {
      total: applications.length,
      applied: applications.filter((a) => a.status === 'APPLIED').length,
      shortlisted: applications.filter((a) => a.status === 'SHORTLISTED').length,
      selected: applications.filter((a) => a.status === 'SELECTED').length,
      rejected: applications.filter((a) => a.status === 'REJECTED').length
    };

    res.json({ job, counts, applications });
  })
);

r.get(
  '/applied-students/export',
  asyncRoute(async (req, res) => {
    const jobId = req.query.jobId ? String(req.query.jobId) : null;
    let job = null;
    if (jobId) {
      job = await db.job.findFirst({
        where: { id: jobId, approval: 'APPROVED' },
        include: { company: { select: { name: true } } }
      });
      if (!job) fail(404, 'Approved job not found');
    }

    const apps = await db.application.findMany({
      where: job ? { jobId: job.id } : { job: { approval: 'APPROVED' } },
      include: applicationInclude,
      orderBy: [{ job: { title: 'asc' } }, { createdAt: 'desc' }]
    });

    const filename = job
      ? `${job.company?.name || 'company'}_${job.title}_applied_students`
      : 'all_approved_jobs_applied_students';

    await audit(req.user.id, 'EXPORT', 'applied-students', job?.id || null, {
      records: apps.length
    });
    await workbookResponse(res, filename, appliedStudentHeaders, apps.map(applicationRow));
  })
);

export default r;
