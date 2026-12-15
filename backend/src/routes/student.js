/**
 * ============================================================================
 * PERIYAR UNIVERSITY PLACEMENT MANAGEMENT PORTAL - STUDENT ROUTES
 * ============================================================================
 * 
 * Provides:
 * - GET    /api/student/dashboard             - Profile completion, eligible jobs, applications, and announcements.
 * - GET    /api/student/profile               - Current student profile details.
 * - PATCH  /api/student/profile               - Update editable profile fields (about, phone, social links).
 * - Dynamic sub-collections (CRUD):
 *   - /api/student/education                  - Academic qualifications (10th, 12th, UG, PG).
 *   - /api/student/skills                     - Technical and career skills.
 *   - /api/student/projects                   - Showcase projects with repository and live URLs.
 *   - /api/student/internships                - Internship history and work experience.
 *   - /api/student/certificates               - Certifications with uploaded file attachments.
 * - GET    /api/student/resumes               - Primary and historical uploaded resumes.
 * - GET    /api/student/jobs                  - Matched, approved, active recruitment opportunities.
 * - GET    /api/student/jobs/:id              - Individual job details with eligibility check.
 * - POST   /api/student/jobs/:id/apply        - Submit application with cover letter and placement cap check.
 * - GET    /api/student/applications          - List submitted applications and timeline milestones.
 * - GET    /api/student/announcements         - Department placement announcements with read tracking.
 */

import { Router } from 'express';
import {
  db,
  asyncRoute,
  fail,
  required,
  cleaned,
  integer,
  urlOf,
  normalizeGender,
  audit,
  notify
} from '../lib/core.js';
import { studentId } from '../middleware/auth.js';
import {
  availableJobsWhere,
  studentEligibility,
  jobInclude,
  eligible
} from '../lib/jobs.js';
import { canAcceptOffer, activeOffersWhere } from '../lib/policies.js';
import {
  announcementInclude,
  studentAnnouncementsWhere
} from '../lib/announcements.js';
import { activeOtherOpportunities } from '../lib/drives.js';

const r = Router();

const studentProfileInclude = {
  user: {
    select: {
      fullName: true,
      email: true,
      status: true
    }
  },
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
};

/**
 * Retrieves the currently authenticated student entity with related records.
 */
async function studentFor(req) {
  const student = await db.student.findUnique({
    where: { id: studentId(req) },
    include: studentProfileInclude
  });
  if (!student) fail(404, 'Student not found');
  return student;
}

// ----------------------------------------------------------------------------
// 1. STUDENT DASHBOARD
// ----------------------------------------------------------------------------
r.get(
  '/dashboard',
  asyncRoute(async (req, res) => {
    const student = await studentFor(req);

    const [jobs, applications, selected, announcements] = await Promise.all([
      db.job.count({
        where: {
          ...availableJobsWhere(),
          ...studentEligibility(student)
        }
      }),
      db.application.findMany({
        where: { studentId: student.id },
        include: { job: { include: { company: true } } },
        orderBy: { createdAt: 'desc' },
        take: 100
      }),
      db.application.count({
        where: { studentId: student.id, status: 'SELECTED' }
      }),
      db.announcement.findMany({
        where: studentAnnouncementsWhere(student.departmentId),
        include: announcementInclude,
        orderBy: { createdAt: 'desc' },
        take: 5
      })
    ]);

    const complete = [
      student.about,
      student.phone,
      student.gender,
      student.photoFileId,
      student.education.length,
      student.skills.length,
      student.projects.length,
      student.internships.length,
      student.certificates.length,
      student.resumes.length
    ].filter(Boolean).length;

    res.json({
      gender: student.gender || null,
      stats: {
        profileCompletion: Math.round((complete / 10) * 100),
        eligibleJobs: jobs,
        applications: applications.length,
        shortlisted: applications.filter((a) => a.status === 'SHORTLISTED').length,
        selected,
        acceptedOffers: applications.filter(
          (a) => a.status === 'SELECTED' && a.offerStatus === 'ACCEPTED'
        ).length
      },
      recentApplications: applications.slice(0, 5),
      announcements
    });
  })
);

// ----------------------------------------------------------------------------
// 2. STUDENT PROFILE
// ----------------------------------------------------------------------------
r.get(
  '/profile',
  asyncRoute(async (req, res) => {
    res.json(await studentFor(req));
  })
);

r.patch(
  '/profile',
  asyncRoute(async (req, res) => {
    const allowed = {
      ...(req.body.about !== undefined ? { about: cleaned(req.body.about, 4000) } : {}),
      ...(req.body.phone !== undefined ? { phone: cleaned(req.body.phone, 30) || null } : {}),
      ...(req.body.gender !== undefined ? { gender: normalizeGender(req.body.gender) } : {}),
      ...(req.body.linkedin !== undefined ? { linkedin: urlOf(req.body.linkedin) } : {}),
      ...(req.body.github !== undefined ? { github: urlOf(req.body.github) } : {}),
      ...(req.body.portfolio !== undefined ? { portfolio: urlOf(req.body.portfolio) } : {}),
      ...(req.body.twitter !== undefined ? { twitter: urlOf(req.body.twitter) } : {})
    };

    const student = await db.student.update({
      where: { id: studentId(req) },
      data: allowed
    });

    res.json(student);
  })
);

// ----------------------------------------------------------------------------
// 3. STUDENT COLLECTIONS (EDUCATION, SKILLS, PROJECTS, INTERNSHIPS, CERTS)
// ----------------------------------------------------------------------------
const collections = {
  education: {
    model: 'education',
    fields: (b) => {
      const score = Number(b.score);
      const year = integer(b.passingYear, 'Passing year');
      const scale = required(b.scale || 'Percentage', 'Scale', 20);
      const scoreMax =
        scale === 'CGPA 10' ? 10 : scale === 'CGPA 4' ? 4 : scale === 'Percentage' ? 100 : null;

      if (scoreMax === null || !Number.isFinite(score) || score < 0 || score > scoreMax) {
        fail(400, 'Score exceeds the selected percentage or CGPA scale');
      }
      if (year < 1950 || year > 2120) {
        fail(400, 'Invalid year');
      }

      return {
        qualification: required(b.qualification, 'Qualification'),
        institution: required(b.institution, 'Institution'),
        board: required(b.board, 'Board'),
        passingYear: year,
        score,
        scale
      };
    }
  },
  skills: {
    model: 'studentSkill',
    fields: (b) => ({
      name: required(b.name, 'Skill', 100)
    })
  },
  projects: {
    model: 'studentProject',
    fields: (b) => ({
      title: required(b.title, 'Title'),
      description: required(b.description, 'Description', 5000),
      technologies: cleaned(b.technologies, 500) || '',
      github: urlOf(b.github),
      liveUrl: urlOf(b.liveUrl)
    })
  },
  internships: {
    model: 'internship',
    fields: (b) => {
      const startDate = new Date(b.startDate);
      const endDate = new Date(b.endDate);
      if (
        !Number.isFinite(startDate.valueOf()) ||
        !Number.isFinite(endDate.valueOf()) ||
        endDate < startDate
      ) {
        fail(400, 'Invalid internship dates');
      }
      return {
        companyName: required(b.companyName, 'Company'),
        domain: required(b.domain, 'Domain'),
        startDate,
        endDate,
        description: required(b.description, 'Description', 5000)
      };
    }
  },
  experiences: {
    model: 'experience',
    fields: (b) => {
      const startDate = new Date(b.startDate);
      if (!Number.isFinite(startDate.valueOf())) {
        fail(400, 'Invalid start date');
      }
      const currentlyWorking = Boolean(b.currentlyWorking);
      let endDate = null;
      if (!currentlyWorking && b.endDate) {
        endDate = new Date(b.endDate);
        if (!Number.isFinite(endDate.valueOf()) || endDate < startDate) {
          fail(400, 'End date must be on or after start date');
        }
      }
      return {
        companyName: required(b.companyName, 'Company name'),
        role: required(b.role, 'Role / Designation'),
        employmentType: cleaned(b.employmentType, 60) || null,
        location: cleaned(b.location, 191) || null,
        startDate,
        endDate,
        currentlyWorking,
        description: required(b.description, 'Work description', 5000)
      };
    }
  },
  certificates: {
    model: 'certificate',
    fields: (b) => ({
      title: required(b.title, 'Title'),
      issuer: required(b.issuer, 'Issuer'),
      year: integer(b.year, 'Year'),
      fileId: cleaned(b.fileId, 36) || null
    })
  },
  backlogs: {
    model: 'studentBacklog',
    fields: (b) => {
      const status = ['ACTIVE', 'CLEARED'].includes(String(b.status || 'ACTIVE').toUpperCase())
        ? String(b.status || 'ACTIVE').toUpperCase()
        : 'ACTIVE';
      return {
        subjectName: required(b.subjectName, 'Subject / Paper Name', 191),
        subjectCode: cleaned(b.subjectCode, 40) || null,
        semester: cleaned(b.semester, 40) || null,
        status,
        remarks: cleaned(b.remarks, 500) || null
      };
    }
  }
};

for (const [path, { model, fields }] of Object.entries(collections)) {
  r.get(
    `/${path}`,
    asyncRoute(async (req, res) => {
      res.json(await db[model].findMany({ where: { studentId: studentId(req) } }));
    })
  );

  r.post(
    `/${path}`,
    asyncRoute(async (req, res) => {
      const data = fields(req.body);
      if (model === 'certificate' && data.fileId) {
        const f = await db.fileAsset.findFirst({
          where: {
            id: data.fileId,
            ownerType: 'STUDENT',
            ownerId: studentId(req),
            purpose: 'certificate'
          }
        });
        if (!f) fail(403, 'Certificate file not accessible');
      }

      const item = await db[model].create({
        data: { ...data, studentId: studentId(req) }
      });
      res.status(201).json(item);
    })
  );

  r.patch(
    `/${path}/:id`,
    asyncRoute(async (req, res) => {
      const record = await db[model].findFirst({
        where: { id: req.params.id, studentId: studentId(req) }
      });
      if (!record) fail(404, 'Record not found');

      const data = fields(req.body);
      if (model === 'certificate' && data.fileId) {
        const f = await db.fileAsset.findFirst({
          where: {
            id: data.fileId,
            ownerType: 'STUDENT',
            ownerId: studentId(req),
            purpose: 'certificate'
          }
        });
        if (!f) fail(403, 'Invalid certificate file');
      }

      res.json(await db[model].update({ where: { id: record.id }, data }));
    })
  );

  r.delete(
    `/${path}/:id`,
    asyncRoute(async (req, res) => {
      const record = await db[model].findFirst({
        where: { id: req.params.id, studentId: studentId(req) }
      });
      if (!record) fail(404, 'Record not found');

      await db[model].delete({ where: { id: record.id } });
      res.json({ message: 'Deleted' });
    })
  );
}

// ----------------------------------------------------------------------------
// 4. RESUMES
// ----------------------------------------------------------------------------
r.get(
  '/resumes',
  asyncRoute(async (req, res) => {
    const resumes = await db.resume.findMany({
      where: { studentId: studentId(req) },
      orderBy: { createdAt: 'desc' }
    });
    const assets = await db.fileAsset.findMany({
      where: { id: { in: resumes.map((r) => r.fileId) } }
    });
    res.json(resumes.map((r) => ({ ...r, file: assets.find((a) => a.id === r.fileId) || null })));
  })
);

// ----------------------------------------------------------------------------
// 5. JOBS & ELIGIBILITY
// ----------------------------------------------------------------------------
r.get(
  '/jobs',
  asyncRoute(async (req, res) => {
    const student = await studentFor(req);
    const jobs = await db.job.findMany({
      where: {
        approval: 'APPROVED',
        active: true,
        archived: false,
        ...studentEligibility(student)
      },
      include: {
        ...jobInclude,
        applications: {
          where: { studentId: student.id },
          select: {
            id: true,
            status: true,
            offerStatus: true,
            offerLetterFileId: true,
            offerLetterName: true,
            offerUploadedAt: true,
            signedOfferLetterFileId: true,
            signedOfferLetterName: true,
            signedOfferUploadedAt: true,
            createdAt: true
          }
        }
      },
      orderBy: { deadline: 'desc' }
    });
    res.json(
      jobs.map(({ applications, ...job }) => ({
        ...job,
        applied: applications.length > 0,
        myApplication: applications[0] || null
      }))
    );
  })
);

r.get(
  '/jobs/:id',
  asyncRoute(async (req, res) => {
    const student = await studentFor(req);
    const job = await db.job.findUnique({
      where: { id: req.params.id },
      include: {
        ...jobInclude,
        company: {
          select: {
            id: true,
            name: true,
            logoFileId: true,
            website: true,
            address: true,
            industry: true,
            employeeSize: true,
            foundedYear: true,
            description: true,
            linkedin: true,
            twitter: true,
            contactName: true,
            contactPhone: true,
            contactEmail: true,
            contactDesignation: true
          }
        },
        applications: {
          where: { studentId: student.id },
          select: {
            id: true,
            status: true,
            offerStatus: true,
            offerLetterFileId: true,
            offerLetterName: true,
            offerUploadedAt: true,
            signedOfferLetterFileId: true,
            signedOfferLetterName: true,
            signedOfferUploadedAt: true,
            createdAt: true
          }
        }
      }
    });

    if (!job || !eligible(student, job)) {
      fail(404, 'Job not available or student not eligible');
    }

    const { applications, ...rest } = job;
    res.json({
      ...rest,
      studentGender: student.gender || null,
      applied: applications.length > 0,
      myApplication: applications[0] || null
    });
  })
);

// ----------------------------------------------------------------------------
// 6. APPLY FOR JOB
// ----------------------------------------------------------------------------
r.post(
  '/jobs/:id/apply',
  asyncRoute(async (req, res) => {
    const student = await studentFor(req);
    const submittedGender =
      req.body.gender !== undefined ? normalizeGender(req.body.gender) : null;

    const application = await db.$transaction(
      async (tx) => {
        // Lock student record to prevent race conditions exceeding 2 offer policy
        await tx.$queryRaw`SELECT id FROM Student WHERE id = ${student.id} FOR UPDATE`;

        if (submittedGender && submittedGender !== student.gender) {
          await tx.student.update({
            where: { id: student.id },
            data: { gender: submittedGender }
          });
        }

        const selected = await tx.application.count({
          where: activeOffersWhere(student.id)
        });
        if (!canAcceptOffer(selected)) {
          fail(409, 'Two active/accepted offers reached. Further applications are not allowed');
        }

        const job = await tx.job.findUnique({
          where: { id: req.params.id },
          include: {
            ...jobInclude,
            company: { select: { id: true, userId: true, name: true } }
          }
        });
        if (!job || !eligible(student, job)) {
          fail(403, 'This job is not currently available to you');
        }

        if (new Date(job.deadline) < new Date()) {
          fail(403, 'Application deadline has passed. Applications are closed for this recruitment drive.');
        }

        const exists = await tx.application.findUnique({
          where: { studentId_jobId: { studentId: student.id, jobId: job.id } }
        });
        if (exists) {
          fail(409, 'You have already applied to this job');
        }

        const resumes = await tx.resume.findMany({
          where: { studentId: student.id },
          orderBy: [{ isPrimary: 'desc' }, { createdAt: 'desc' }]
        });
        const validFiles = resumes.length
          ? await tx.fileAsset.findMany({
            where: { id: { in: resumes.map((x) => x.fileId) } },
            select: { id: true }
          })
          : [];
        const resume = resumes.find((x) => validFiles.some((f) => f.id === x.fileId));
        if (!resume) {
          fail(400, 'Upload a resume before applying');
        }

        const created = await tx.application.create({
          data: {
            studentId: student.id,
            jobId: job.id,
            coverLetter: cleaned(req.body.coverLetter, 5000),
            resumeFileId: resume.fileId,
            history: {
              create: {
                actorUserId: req.user.id,
                toStatus: 'APPLIED'
              }
            }
          }
        });

        await notify(job.company.userId, `New application for ${job.title}`, tx);
        return created;
      },
      { isolationLevel: 'Serializable', timeout: 15000 }
    );

    await audit(req.user.id, 'APPLY', 'application', application.id);
    res.status(201).json(application);
  })
);

// ----------------------------------------------------------------------------
// 7. TRACK APPLICATIONS
// ----------------------------------------------------------------------------
r.get(
  '/applications',
  asyncRoute(async (req, res) => {
    const applications = await db.application.findMany({
      where: { studentId: studentId(req) },
      include: {
        job: { include: { company: true } },
        history: { orderBy: { createdAt: 'asc' } }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(applications);
  })
);

r.post(
  '/applications/:id/respond-offer',
  asyncRoute(async (req, res) => {
    const decision = String(req.body.decision || '').toUpperCase();
    if (!['ACCEPTED', 'DECLINED'].includes(decision)) {
      fail(400, 'Choose ACCEPTED or DECLINED');
    }
    const note = cleaned(req.body.note, 500) || null;

    const updated = await db.$transaction(
      async (tx) => {
        const sId = studentId(req);
        await tx.$queryRaw`SELECT id FROM Student WHERE id = ${sId} FOR UPDATE`;

        const app = await tx.application.findFirst({
          where: { id: req.params.id, studentId: sId },
          include: {
            job: { include: { company: true } },
            student: { include: { user: { select: { fullName: true } } } }
          }
        });
        if (!app) fail(404, 'Application not found');
        if (app.status !== 'SELECTED') {
          fail(409, 'You can only respond to selected job offers');
        }
        if (!app.offerLetterFileId) {
          fail(400, 'Offer acceptance is unlocked only after the company uploads your offer letter');
        }
        if (app.offerStatus && app.offerStatus !== 'PENDING') {
          fail(409, `You have already ${app.offerStatus.toLowerCase()} this offer`);
        }

        let signedOfferFile = null;
        if (decision === 'ACCEPTED') {
          const acceptedCount = await tx.application.count({
            where: {
              studentId: sId,
              status: 'SELECTED',
              offerStatus: 'ACCEPTED'
            }
          });
          if (!canAcceptOffer(acceptedCount)) {
            fail(409, 'Maximum limit reached: A student can accept at most two placement offers');
          }
          const signedFileId = cleaned(req.body.signedOfferLetterFileId, 100);
          if (!signedFileId) {
            fail(
              400,
              'Please download the offer letter, sign it, and upload your signed offer letter PDF before accepting'
            );
          }
          signedOfferFile = await tx.fileAsset.findUnique({ where: { id: signedFileId } });
          const isPdf =
            signedOfferFile &&
            (signedOfferFile.mimeType === 'application/pdf' ||
              String(signedOfferFile.originalName || '').toLowerCase().endsWith('.pdf'));
          if (
            !signedOfferFile ||
            signedOfferFile.ownerType !== 'STUDENT' ||
            signedOfferFile.ownerId !== sId ||
            signedOfferFile.purpose !== 'signed_offer_letter' ||
            !isPdf
          ) {
            fail(400, 'Signed offer letter must be a valid PDF uploaded by you');
          }
        }

        const next = await tx.application.update({
          where: { id: app.id },
          data: {
            offerStatus: decision,
            offerRespondedAt: new Date(),
            offerResponseNote: note,
            ...(decision === 'ACCEPTED' && signedOfferFile
              ? {
                  signedOfferLetterFileId: signedOfferFile.id,
                  signedOfferLetterName: signedOfferFile.originalName,
                  signedOfferLetterMime: signedOfferFile.mimeType,
                  signedOfferUploadedAt: new Date()
                }
              : {}),
            history: {
              create: {
                fromStatus: app.status,
                toStatus: app.status,
                actorUserId: req.user.id,
                note:
                  decision === 'ACCEPTED'
                    ? `Student uploaded signed offer letter PDF and accepted the offer${note ? `: ${note}` : ''}`.slice(0, 500)
                    : `Student declined the offer letter${note ? `: ${note}` : ''}`.slice(0, 500)
              }
            }
          }
        });

        await notify(
          app.job.company.userId,
          `${app.student.user.fullName} has ${decision === 'ACCEPTED' ? 'accepted' : 'declined'} your offer for ${app.job.title}.`,
          tx
        );

        return next;
      },
      { isolationLevel: 'Serializable', timeout: 15000 }
    );

    await audit(req.user.id, `OFFER_${decision}`, 'application', updated.id);
    res.json(updated);
  })
);

// ----------------------------------------------------------------------------
// 8. ANNOUNCEMENTS
// ----------------------------------------------------------------------------
r.get(
  '/announcements',
  asyncRoute(async (req, res) => {
    const student = await studentFor(req);
    const announcements = await db.announcement.findMany({
      where: studentAnnouncementsWhere(student.departmentId),
      include: {
        ...announcementInclude,
        reads: { where: { userId: req.user.id } }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(announcements);
  })
);

// ----------------------------------------------------------------------------
// 9. OTHER JOB OPPORTUNITIES (ADMIN POSTED EXTERNAL / OFF-CAMPUS ROLES)
// ----------------------------------------------------------------------------
r.get(
  '/other-opportunities',
  asyncRoute(async (req, res) => {
    const items = await activeOtherOpportunities();
    res.json(items);
  })
);

export default r;
