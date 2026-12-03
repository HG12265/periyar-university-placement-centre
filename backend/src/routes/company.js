/**
 * ============================================================================
 * PERIYAR UNIVERSITY PLACEMENT MANAGEMENT PORTAL - RECRUITER / COMPANY ROUTES
 * ============================================================================
 * 
 * Provides:
 * - GET    /api/company/dashboard            - Company recruitment statistics and applicants per job.
 * - GET    /api/company/profile              - Recruiter company details.
 * - PATCH  /api/company/profile              - Update corporate profile (website, industry, size, links).
 * - GET    /api/company/jobs                 - List company's posted recruitment drives.
 * - POST   /api/company/jobs                 - Create new job drive (enters PENDING approval).
 * - PATCH  /api/company/jobs/:id             - Edit job details and reset to PENDING re-approval.
 * - PATCH  /api/company/jobs/:id/status      - Activate, deactivate, or archive job postings.
 * - GET    /api/company/applicants           - List applicant candidates with deep academic/portfolio data.
 * - PATCH  /api/company/applications/:id/status - Progress candidate (SHORTLISTED, SELECTED, REJECTED).
 * - GET    /api/company/applicants/export    - Export applicant list (.xlsx).
 * - GET    /api/company/report               - Hiring summary analytics by job drive.
 * - GET    /api/company/report/export        - Export recruitment summary report (.xlsx).
 */

import { Router } from 'express';
import {
  db,
  asyncRoute,
  fail,
  required,
  cleaned,
  emailOf,
  urlOf,
  audit,
  notify
} from '../lib/core.js';
import { companyId } from '../middleware/auth.js';
import {
  validateJob,
  targetCreates,
  updateTargets,
  jobInclude
} from '../lib/jobs.js';
import {
  workbookResponse,
  studentHeaders,
  applicationRow,
  applicationInclude
} from '../lib/excel.js';
import { canTransition, canAcceptOffer, activeOffersWhere } from '../lib/policies.js';
import { buildCompanyAnalytics } from '../lib/analytics.js';
import { cleanupFileAsset } from '../lib/announcements.js';
import {
  driveInclude,
  parseDrivePayload,
  notifyDriveAudience
} from '../lib/drives.js';

const r = Router();

const applicantInclude = {
  ...applicationInclude,
  history: {
    orderBy: { createdAt: 'asc' }
  },
  student: {
    include: {
      user: { select: { fullName: true, email: true } },
      department: true,
      programme: true,
      education: true,
      backlogs: { orderBy: [{ status: 'asc' }, { createdAt: 'desc' }] },
      skills: true,
      projects: true,
      internships: true,
      experiences: true,
      certificates: true,
      resumes: true
    }
  }
};

// ----------------------------------------------------------------------------
// 1. RECRUITMENT DASHBOARD
// ----------------------------------------------------------------------------
r.get(
  '/dashboard',
  asyncRoute(async (req, res) => {
    const id = companyId(req);
    const jobs = await db.job.findMany({
      where: { companyId: id },
      select: { id: true, approval: true, title: true }
    });

    const apps = await db.application.findMany({
      where: { job: { companyId: id } },
      select: { status: true, jobId: true }
    });

    const stats = {
      jobs: jobs.length,
      approved: jobs.filter((j) => j.approval === 'APPROVED').length,
      pending: jobs.filter((j) => j.approval === 'PENDING').length,
      applicants: apps.length,
      shortlisted: apps.filter((a) => a.status === 'SHORTLISTED').length,
      selected: apps.filter((a) => a.status === 'SELECTED').length
    };

    res.json({
      stats,
      byJob: jobs.map((j) => ({
        name: j.title,
        applicants: apps.filter((a) => a.jobId === j.id).length
      }))
    });
  })
);

// ----------------------------------------------------------------------------
// 2. COMPANY PROFILE
// ----------------------------------------------------------------------------
r.get(
  '/profile',
  asyncRoute(async (req, res) => {
    const profile = await db.company.findUnique({
      where: { id: companyId(req) },
      include: {
        user: { select: { email: true, status: true } }
      }
    });
    res.json(profile);
  })
);

r.patch(
  '/profile',
  asyncRoute(async (req, res) => {
    const b = req.body;
    const item = await db.company.update({
      where: { id: companyId(req) },
      data: {
        website: urlOf(b.website),
        address: cleaned(b.address, 2000),
        industry: cleaned(b.industry),
        employeeSize: cleaned(b.employeeSize, 100),
        foundedYear: b.foundedYear ? Number(b.foundedYear) : null,
        description: cleaned(b.description, 7000),
        linkedin: urlOf(b.linkedin),
        twitter: urlOf(b.twitter),
        contactName: cleaned(b.contactName, 191) || null,
        contactPhone: cleaned(b.contactPhone, 30) || null,
        contactEmail: cleaned(b.contactEmail, 191) ? emailOf(b.contactEmail) : null,
        contactDesignation: cleaned(b.contactDesignation, 191) || null
      }
    });
    res.json(item);
  })
);

// ----------------------------------------------------------------------------
// 3. JOB POSTINGS & MANAGEMENT
// ----------------------------------------------------------------------------
r.get(
  '/jobs',
  asyncRoute(async (req, res) => {
    const jobs = await db.job.findMany({
      where: { companyId: companyId(req) },
      include: {
        ...jobInclude,
        _count: { select: { applications: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(jobs);
  })
);

r.post(
  '/jobs',
  asyncRoute(async (req, res) => {
    const input = await validateJob(req.body);
    const item = await db.job.create({
      data: {
        companyId: companyId(req),
        ...input.data,
        ...targetCreates(input)
      },
      include: jobInclude
    });

    await audit(req.user.id, 'CREATE_JOB', 'job', item.id);
    res.status(201).json(item);
  })
);

r.patch(
  '/jobs/:id',
  asyncRoute(async (req, res) => {
    const original = await db.job.findFirst({
      where: { id: req.params.id, companyId: companyId(req) }
    });
    if (!original) fail(404, 'Job not found');
    if (original.archived) fail(409, 'Archived jobs cannot be edited');

    const input = await validateJob(req.body);

    const item = await db.$transaction(async (tx) => {
      const job = await tx.job.update({
        where: { id: original.id },
        data: {
          ...input.data,
          approval: 'PENDING',
          rejectionReason: null,
          reviewedAt: null,
          reviewedBy: null
        }
      });
      await updateTargets(tx, job.id, input);
      return job;
    });

    await audit(req.user.id, 'UPDATE_JOB', 'job', item.id);
    res.json(item);
  })
);

r.patch(
  '/jobs/:id/status',
  asyncRoute(async (req, res) => {
    const original = await db.job.findFirst({
      where: { id: req.params.id, companyId: companyId(req) }
    });
    if (!original) fail(404, 'Job not found');

    const action = req.body.action;
    if (!['activate', 'deactivate', 'archive'].includes(action)) {
      fail(400, 'Invalid action');
    }

    const data =
      action === 'archive'
        ? { archived: true, active: false }
        : { active: action === 'activate' };

    const updated = await db.job.update({
      where: { id: original.id },
      data
    });

    res.json(updated);
  })
);

r.delete(
  '/jobs/:id',
  asyncRoute(async (req, res) => {
    const original = await db.job.findFirst({
      where: { id: req.params.id, companyId: companyId(req) }
    });
    if (!original) fail(404, 'Job not found');

    await db.$transaction(async (tx) => {
      const apps = await tx.application.findMany({
        where: { jobId: original.id },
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
      await tx.jobDepartment.deleteMany({ where: { jobId: original.id } });
      await tx.jobProgramme.deleteMany({ where: { jobId: original.id } });
      await tx.jobYear.deleteMany({ where: { jobId: original.id } });
      await tx.placementDrive.deleteMany({ where: { jobId: original.id } });
      await tx.job.delete({ where: { id: original.id } });
    });

    await audit(req.user.id, 'DELETE_JOB', 'job', original.id, { title: original.title });
    res.json({ message: `Job "${original.title}" permanently deleted` });
  })
);

// ----------------------------------------------------------------------------
// 4. CANDIDATE APPLICANTS & SCREENING
// ----------------------------------------------------------------------------
r.get(
  '/applicants',
  asyncRoute(async (req, res) => {
    const where = { job: { companyId: companyId(req) } };
    if (req.query.jobId) {
      where.jobId = String(req.query.jobId);
    }

    const apps = await db.application.findMany({
      where,
      include: applicantInclude,
      orderBy: { createdAt: 'desc' }
    });

    // Collect all candidate resume file IDs to verify they exist in FileAsset
    const allFileIds = new Set();
    for (const a of apps) {
      if (a.resumeFileId) allFileIds.add(a.resumeFileId);
      for (const r of a.student?.resumes || []) {
        if (r.fileId) allFileIds.add(r.fileId);
      }
    }
    const existingFiles = allFileIds.size
      ? new Set(
          (
            await db.fileAsset.findMany({
              where: { id: { in: [...allFileIds] } },
              select: { id: true }
            })
          ).map((f) => f.id)
        )
      : new Set();

    const resolved = apps.map((a) => {
      const sortedResumes = [...(a.student?.resumes || [])].sort(
        (x, y) => Number(y.isPrimary) - Number(x.isPrimary) || new Date(y.createdAt) - new Date(x.createdAt)
      );
      const validPrimary = sortedResumes.find((r) => existingFiles.has(r.fileId));
      const effectiveResumeFileId = existingFiles.has(a.resumeFileId)
        ? a.resumeFileId
        : validPrimary?.fileId || null;

      return {
        ...a,
        resumeFileId: effectiveResumeFileId || a.resumeFileId,
        hasValidResume: Boolean(effectiveResumeFileId)
      };
    });

    res.json(resolved);
  })
);

r.patch(
  '/applications/:id/status',
  asyncRoute(async (req, res) => {
    const status = req.body.status;
    if (!['SHORTLISTED', 'SELECTED', 'REJECTED'].includes(status)) {
      fail(400, 'Invalid application status');
    }

    const original = await db.application.findFirst({
      where: { id: req.params.id, job: { companyId: companyId(req) } },
      include: { job: true, student: true }
    });
    if (!original) fail(404, 'Applicant not found');

    if (!canTransition(original.status, status)) {
      fail(409, `Cannot change ${original.status} to ${status}`);
    }

    const updated = await db.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT id FROM Student WHERE id = ${original.studentId} FOR UPDATE`;

        const app = await tx.application.findUnique({ where: { id: original.id } });
        if (!canTransition(app.status, status)) {
          fail(409, 'Application status changed. Refresh and retry');
        }

        if (status === 'SELECTED') {
          const count = await tx.application.count({
            where: activeOffersWhere(original.studentId)
          });
          if (!canAcceptOffer(count)) {
            fail(409, 'Selection blocked: student already holds two active or accepted offers');
          }
        }

        const next = await tx.application.update({
          where: { id: original.id },
          data: {
            status,
            selectedAt: status === 'SELECTED' ? new Date() : null,
            offerStatus: status === 'SELECTED' ? 'PENDING' : null,
            history: {
              create: {
                fromStatus: app.status,
                toStatus: status,
                actorUserId: req.user.id
              }
            }
          }
        });

        await notify(
          original.student.userId,
          `Your ${original.job.title} application is ${status.toLowerCase()}`,
          tx
        );
        return next;
      },
      { isolationLevel: 'Serializable', timeout: 15000 }
    );

    await audit(req.user.id, 'APPLICATION_STATUS', 'application', original.id, {
      from: original.status,
      to: status
    });

    res.json(updated);
  })
);

r.post(
  '/applications/:id/offer-letter',
  asyncRoute(async (req, res) => {
    const original = await db.application.findFirst({
      where: { id: req.params.id, job: { companyId: companyId(req) } },
      include: { job: { include: { company: true } }, student: true }
    });
    if (!original) fail(404, 'Applicant not found');
    if (original.status !== 'SELECTED') {
      fail(409, 'Offer letters can only be uploaded for SELECTED candidates');
    }

    const fileId = required(req.body.offerLetterFileId, 'Offer letter file', 36);
    const file = await db.fileAsset.findFirst({
      where: {
        id: fileId,
        ownerType: 'COMPANY',
        ownerId: companyId(req),
        purpose: 'offer_letter'
      }
    });
    if (!file) fail(400, 'Uploaded offer letter file not found or invalid');

    const oldFileId =
      original.offerLetterFileId && original.offerLetterFileId !== file.id
        ? original.offerLetterFileId
        : null;

    const updated = await db.$transaction(async (tx) => {
      const next = await tx.application.update({
        where: { id: original.id },
        data: {
          offerLetterFileId: file.id,
          offerLetterName: file.originalName,
          offerLetterMime: file.mimeType,
          offerUploadedAt: new Date(),
          offerStatus: original.offerStatus || 'PENDING',
          history: {
            create: {
              fromStatus: original.status,
              toStatus: original.status,
              actorUserId: req.user.id,
              note: `Offer letter uploaded: ${file.originalName}`.slice(0, 500)
            }
          }
        }
      });

      await notify(
        original.student.userId,
        `Offer letter uploaded for ${original.job.title} at ${original.job.company.name}. Open Application Tracking to review and accept your offer.`,
        tx
      );
      return next;
    });

    if (oldFileId) {
      await cleanupFileAsset(oldFileId);
    }

    await audit(req.user.id, 'UPLOAD_OFFER_LETTER', 'application', original.id, {
      fileId: file.id
    });
    res.json(updated);
  })
);

r.delete(
  '/applications/:id/offer-letter',
  asyncRoute(async (req, res) => {
    const original = await db.application.findFirst({
      where: { id: req.params.id, job: { companyId: companyId(req) } }
    });
    if (!original) fail(404, 'Applicant not found');
    if (original.offerStatus === 'ACCEPTED') {
      fail(409, 'Cannot remove an offer letter after the student has accepted the offer');
    }

    const oldFileId = original.offerLetterFileId;
    const updated = await db.application.update({
      where: { id: original.id },
      data: {
        offerLetterFileId: null,
        offerLetterName: null,
        offerLetterMime: null,
        offerUploadedAt: null
      }
    });

    if (oldFileId) {
      await cleanupFileAsset(oldFileId);
    }

    await audit(req.user.id, 'REMOVE_OFFER_LETTER', 'application', original.id);
    res.json(updated);
  })
);

r.get(
  '/applicants/export',
  asyncRoute(async (req, res) => {
    const where = { job: { companyId: companyId(req) } };
    if (req.query.jobId) {
      where.jobId = String(req.query.jobId);
    }

    const apps = await db.application.findMany({
      where,
      include: applicationInclude
    });

    await workbookResponse(res, 'company_applicants', studentHeaders, apps.map(applicationRow));
  })
);

// ----------------------------------------------------------------------------
// 5. HIRING REPORTS & ANALYTICS
// ----------------------------------------------------------------------------
r.get(
  '/report',
  asyncRoute(async (req, res) => {
    const jobs = await db.job.findMany({
      where: { companyId: companyId(req) },
      include: {
        _count: { select: { applications: true } },
        applications: {
          include: {
            student: {
              include: {
                department: true,
                programme: true
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const allApps = jobs.flatMap((j) => j.applications);
    const analytics = buildCompanyAnalytics(allApps);

    res.json({
      rows: jobs.map((j) => ({
        id: j.id,
        job: j.title,
        openings: j.openings ?? 0,
        approval: j.approval,
        jobType: j.jobType,
        active: j.active,
        archived: j.archived,
        deadline: j.deadline,
        createdAt: j.createdAt,
        applications: j.applications.length,
        shortlisted: j.applications.filter((a) => a.status === 'SHORTLISTED').length,
        selected: j.applications.filter((a) => a.status === 'SELECTED').length,
        accepted: j.applications.filter(
          (a) => a.status === 'SELECTED' && a.offerStatus === 'ACCEPTED'
        ).length,
        rejected: j.applications.filter((a) => a.status === 'REJECTED').length
      })),
      ...analytics
    });
  })
);

r.get(
  '/report/export',
  asyncRoute(async (req, res) => {
    const jobs = await db.job.findMany({
      where: { companyId: companyId(req) },
      include: {
        applications: { select: { status: true, offerStatus: true } }
      }
    });

    const headers = [
      ['job', 'Job Title', 35],
      ['openings', 'Openings', 14],
      ['approval', 'Approval', 18],
      ['applications', 'Applications', 18],
      ['shortlisted', 'Shortlisted', 18],
      ['selected', 'Selected', 18],
      ['accepted', 'Offers Accepted', 18],
      ['rejected', 'Rejected', 18]
    ];

    const rows = jobs.map((j) => ({
      job: j.title,
      openings: j.openings ?? 0,
      approval: j.approval,
      applications: j.applications.length,
      shortlisted: j.applications.filter((a) => a.status === 'SHORTLISTED').length,
      selected: j.applications.filter((a) => a.status === 'SELECTED').length,
      accepted: j.applications.filter(
        (a) => a.status === 'SELECTED' && a.offerStatus === 'ACCEPTED'
      ).length,
      rejected: j.applications.filter((a) => a.status === 'REJECTED').length
    }));

    await workbookResponse(res, 'company_recruitment_summary', headers, rows);
  })
);

// ----------------------------------------------------------------------------
// 6. PLACEMENT DRIVES SCHEDULING & ATTENDEES VIEW
// ----------------------------------------------------------------------------
r.get(
  '/drives',
  asyncRoute(async (req, res) => {
    const cid = companyId(req);
    const [jobs, drives] = await Promise.all([
      db.job.findMany({
        where: { companyId: cid },
        include: {
          ...jobInclude,
          departments: { include: { department: true } },
          programmes: { include: { programme: true } },
          _count: { select: { applications: true, drives: true } }
        },
        orderBy: { createdAt: 'desc' }
      }),
      db.placementDrive.findMany({
        where: { companyId: cid },
        include: driveInclude,
        orderBy: [{ driveDate: 'asc' }, { createdAt: 'desc' }]
      })
    ]);

    res.json({ jobs, drives });
  })
);

r.post(
  '/jobs/:jobId/drives',
  asyncRoute(async (req, res) => {
    const cid = companyId(req);
    const job = await db.job.findFirst({
      where: { id: req.params.jobId, companyId: cid },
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

    const data = parseDrivePayload(req.body, `${job.title} - Campus Drive`);
    const drive = await db.placementDrive.create({
      data: {
        jobId: job.id,
        companyId: cid,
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
    const cid = companyId(req);
    const existing = await db.placementDrive.findFirst({
      where: { id: req.params.id, companyId: cid },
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
    if (!existing) fail(404, 'Drive not found');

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
    const cid = companyId(req);
    const existing = await db.placementDrive.findFirst({
      where: { id: req.params.id, companyId: cid }
    });
    if (!existing) fail(404, 'Drive not found');

    await db.placementDrive.delete({ where: { id: existing.id } });
    await audit(req.user.id, 'DELETE_DRIVE', 'placementDrive', existing.id, {
      title: existing.title
    });
    res.json({ message: 'Placement drive removed' });
  })
);

r.get(
  '/drives/:id/attendees',
  asyncRoute(async (req, res) => {
    const cid = companyId(req);
    const drive = await db.placementDrive.findFirst({
      where: { id: req.params.id, companyId: cid },
      include: driveInclude
    });
    if (!drive) fail(404, 'Drive not found');

    const [attendances, apps] = await Promise.all([
      db.driveAttendance.findMany({
        where: { driveId: drive.id },
        include: {
          student: {
            include: {
              user: { select: { fullName: true, email: true } },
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
    res.json({
      drive,
      attendees: attendances.map((a) => ({
        ...a,
        applied: appMap.has(a.studentId),
        applicationStatus: appMap.get(a.studentId) || null
      }))
    });
  })
);

export default r;
