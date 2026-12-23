/**
 * ============================================================================
 * PERIYAR UNIVERSITY PLACEMENT MANAGEMENT PORTAL - JOB EMAIL NOTIFICATIONS
 * ============================================================================
 *
 * Uses the existing transactional mail() helper (Brevo HTTPS API / SMTP) for:
 * 1. New Job Posted by Company  -> Notifies Placement Admin
 * 2. Job Approved by Admin      -> Notifies Eligible Department Coordinators
 */

import { db } from './core.js';
import { mail } from '../routes/auth.js';

const DEFAULT_ADMIN_EMAIL = 'placement@periyaruniversity.ac.in';

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const appBaseUrl = () => {
  const base = (process.env.FRONTEND_URL || 'https://periyaruniversity.ac.in')
    .split(',')[0]
    .trim()
    .replace(/\/$/, '');
  return base.includes('/placement_centre') ? base : `${base}/placement_centre`;
};

const formatSalary = (job) => {
  const min = job?.salaryMin != null ? Number(job.salaryMin) : null;
  const max = job?.salaryMax != null ? Number(job.salaryMax) : null;
  const unit = job?.salaryUnit || 'LPA';
  if (min && max) return `${min}–${max} ${unit}`;
  if (min || max) return `${min || max} ${unit}`;
  return 'Disclosed during interview';
};

const formatDeadline = (d) => {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata'
  });
};

async function resolveTargetLabels(job) {
  const deptIds = (job.departments || []).map((d) => d.departmentId).filter(Boolean);
  const progIds = (job.programmes || []).map((p) => p.programmeId).filter(Boolean);
  const years = (job.years || []).map((y) => y.year).filter(Boolean).sort((a, b) => a - b);

  const [depts, progs] = await Promise.all([
    deptIds.length
      ? db.department.findMany({
          where: { id: { in: deptIds } },
          select: { name: true },
          orderBy: { name: 'asc' }
        })
      : [],
    progIds.length
      ? db.programme.findMany({
          where: { id: { in: progIds } },
          select: { name: true },
          orderBy: { name: 'asc' }
        })
      : []
  ]);

  return {
    deptIds,
    departmentsLabel: depts.length ? depts.map((d) => d.name).join(', ') : 'All Departments',
    programmesLabel: progs.length ? progs.map((p) => p.name).join(', ') : 'All Programmes',
    yearsLabel: years.length ? years.join(', ') : 'All Passing-Out Years'
  };
}

function buildJobDetailsEmail({
  heading,
  greeting,
  intro,
  job,
  labels,
  ctaLabel,
  ctaUrl
}) {
  const companyName = job.company?.name || 'Recruiting Company';
  const salary = formatSalary(job);
  const deadline = formatDeadline(job.deadline);
  const openings = job.openings > 0 ? String(job.openings) : 'Not specified';
  const rawDesc = String(job.description || '').trim();
  const descPreview = rawDesc.length > 450 ? `${rawDesc.slice(0, 450)}...` : rawDesc;

  const rows = [
    ['Company Name', companyName],
    ['Job Position', job.title || '—'],
    ['Job Type', job.jobType || '—'],
    ['Work Mode', job.workMode || 'On-site'],
    ['Location', job.location || '—'],
    ['Salary / Package', salary],
    ['Openings', openings],
    ['Application Deadline', deadline],
    ['Eligible Departments', labels.departmentsLabel],
    ['Eligible Programmes', labels.programmesLabel],
    ['Passing-Out Years', labels.yearsLabel]
  ];

  const textBody = [
    greeting,
    '',
    intro,
    '',
    ...rows.map(([k, v]) => `${k}: ${v}`),
    ...(descPreview ? ['', 'Description:', descPreview] : []),
    '',
    `${ctaLabel}: ${ctaUrl}`,
    '',
    'Periyar University · Centralized Placement Management Portal'
  ].join('\n');

  const htmlRows = rows
    .map(
      ([k, v]) =>
        `<tr>
          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#334155;width:38%;font-size:13.5px;">${escapeHtml(k)}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f233a;font-size:13.5px;">${escapeHtml(v)}</td>
        </tr>`
    )
    .join('');

  const htmlBody = `<div style="font-family:sans-serif;max-width:600px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;background:#ffffff;">
    <h2 style="color:#122d46;margin-top:0;margin-bottom:10px;">${escapeHtml(heading)}</h2>
    <p style="color:#4a5568;font-size:14.5px;line-height:1.6;margin:0 0 8px;">${escapeHtml(greeting)}</p>
    <p style="color:#4a5568;font-size:14.5px;line-height:1.6;margin:0 0 18px;">${escapeHtml(intro)}</p>
    <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">
      ${htmlRows}
    </table>
    ${
      descPreview
        ? `<div style="margin-top:16px;padding:12px 14px;background:#f8fafc;border-left:3px solid #167d8d;border-radius:6px;">
            <div style="font-size:12px;font-weight:700;color:#0f766e;margin-bottom:4px;text-transform:uppercase;">Job Description</div>
            <p style="margin:0;color:#334155;font-size:13.5px;line-height:1.55;white-space:pre-line;">${escapeHtml(descPreview)}</p>
          </div>`
        : ''
    }
    <div style="text-align:center;margin:26px 0 18px;">
      <a href="${escapeHtml(ctaUrl)}" style="background:#167d8d;color:#ffffff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block;">${escapeHtml(ctaLabel)}</a>
    </div>
    <hr style="border:none;border-top:1px solid #e2e8f0;margin:20px 0;" />
    <p style="color:#94a3b8;font-size:12px;margin:0;">Periyar University · Centralized Placement Management Portal</p>
  </div>`;

  return { textBody, htmlBody };
}

/**
 * 1. Sends email to Placement Admin when a company posts a new job.
 */
export async function notifyAdminNewJob(job) {
  try {
    const adminEmail = String(process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim();
    if (!adminEmail || !job) return false;

    const labels = await resolveTargetLabels(job);
    const companyName = job.company?.name || 'Recruiting Company';
    const subject = `New Job Posted for Approval: ${companyName} — ${job.title}`;
    const ctaUrl = `${appBaseUrl()}/admin/job-approvals`;

    const { textBody, htmlBody } = buildJobDetailsEmail({
      heading: 'New Job Posted for Approval',
      greeting: 'Hello Placement Administrator,',
      intro: `${companyName} has submitted a new job posting on the Periyar University Placement Portal. Please review and approve or reject it.`,
      job,
      labels,
      ctaLabel: 'Review Job Posting',
      ctaUrl
    });

    return await mail(adminEmail, subject, textBody, htmlBody);
  } catch (err) {
    console.error('[notifyAdminNewJob Error]', err.message);
    return false;
  }
}

/**
 * 2. Sends email to all eligible Department Coordinators when Admin approves a job.
 */
export async function notifyCoordinatorsJobApproved(job) {
  try {
    if (!job) return 0;

    const labels = await resolveTargetLabels(job);
    const where = {
      user: { status: 'ACTIVE' },
      ...(labels.deptIds.length ? { departmentId: { in: labels.deptIds } } : {})
    };

    const coordinators = await db.coordinator.findMany({
      where,
      include: {
        user: { select: { email: true, fullName: true } }
      }
    });

    const uniqueRecipients = new Map();
    for (const c of coordinators) {
      const email = String(c.user?.email || '').trim().toLowerCase();
      if (email && !uniqueRecipients.has(email)) {
        uniqueRecipients.set(email, c.user?.fullName || 'Department Coordinator');
      }
    }

    if (uniqueRecipients.size === 0) return 0;

    const companyName = job.company?.name || 'Recruiting Company';
    const subject = `New Job: ${companyName} — ${job.title}`;
    const ctaUrl = `${appBaseUrl()}/coordinator/jobs`;

    const results = await Promise.allSettled(
      Array.from(uniqueRecipients.entries()).map(([email, fullName]) => {
        const { textBody, htmlBody } = buildJobDetailsEmail({
          heading: 'New Job Opportunity Approved',
          greeting: `Hello ${fullName},`,
          intro: `A new recruitment drive from ${companyName} has been approved by the Placement Administration and is now open for your eligible students.`,
          job,
          labels,
          ctaLabel: 'View Department Jobs',
          ctaUrl
        });
        return mail(email, subject, textBody, htmlBody);
      })
    );

    return results.filter((r) => r.status === 'fulfilled' && r.value).length;
  } catch (err) {
    console.error('[notifyCoordinatorsJobApproved Error]', err.message);
    return 0;
  }
}
