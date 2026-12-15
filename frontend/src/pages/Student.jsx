/**
 * ============================================================================
 * PERIYAR UNIVERSITY PLACEMENT MANAGEMENT SYSTEM - STUDENT PORTAL PAGES
 * ============================================================================
 * 
 * Provides views and management interfaces for student candidates:
 * 1. StudentDashboard     - Overview of profile status, eligible drives, and active applications.
 * 2. StudentProfile       - Read/write access to personal and professional details.
 * 3. StudentCollection    - Dynamic collection manager for qualifications, skills, projects,
 *                           internships, and certifications.
 * 4. ResumeManager        - Upload and manage active primary resume and document history.
 * 5. StudentJobs          - Matched, administrator-approved eligible campus placement jobs.
 * 6. ApplyJob             - Detailed view and application submission with cover letter.
 * 7. ApplicationTracking  - Status progression and milestone timeline of past applications.
 * 8. StudentAnnouncements - Notices broadcasted specifically by the department coordinator.
 */

import React, { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  BriefcaseBusiness,
  FileText,
  ArrowRight,
  PlusCircle,
  Download,
  Trash2,
  BookOpen,
  Award,
  CheckCircle2,
  UserCircle2,
  CalendarClock,
  UploadCloud,
  ExternalLink,
  MapPin,
  Building2,
  IndianRupee,
  Laptop,
  ArrowLeft,
  Globe,
  Users,
  AlertCircle,
  XCircle,
  Search,
  RotateCcw,
  X,
  Calendar
} from 'lucide-react';
import { api, fileUrl, errorText } from '../context/Auth.jsx';
import {
  PageHeading,
  StatGrid,
  Card,
  Badge,
  DataTable,
  Empty,
  Modal,
  CrudForm,
  Button,
  useLoad,
  Loading,
  Notice,
  useAction,
  FileUpload,
  DateFmt,
  AnnouncementAttachment,
  JobAttachment,
  CompanyProfileModal,
  OtherOpportunityCard,
  OtherOpportunityModal
} from '../components/UI.jsx';

// ============================================================================
// 1. STUDENT DASHBOARD
// ============================================================================
/**
 * Main dashboard view for students showing key metrics, profile completion,
 * recent application status, and coordinator announcements.
 */
export function StudentDashboard() {
  const { data, loading, error, reload } = useLoad('/student/dashboard');
  const { execute: saveGender, busy: savingGender, error: genderError } = useAction();

  if (loading) return <Loading />;
  if (error) return <Notice type="error" message={error} />;

  const s = data.stats;

  return (
    <>
      <PageHeading
        eyebrow="Student career workspace"
        title="Your Placement Dashboard"
        description="Career preparation, eligible opportunities and application progress—all in one place."
      />

      {!data.gender && (
        <div
          style={{
            marginBottom: 18,
            padding: '14px 18px',
            borderRadius: 12,
            background: '#fffbeb',
            border: '1.5px solid #fcd34d',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12
          }}
        >
          <div>
            <strong style={{ display: 'block', fontSize: 14, color: '#92400e' }}>
              Complete Your Profile: Select Your Gender
            </strong>
            <small style={{ color: '#b45309' }}>
              Required for university placement analytics and Excel reports. Click once to save.
            </small>
            {genderError && (
              <div style={{ color: '#b91c1c', fontSize: 12, marginTop: 4 }}>{genderError}</div>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {['Male', 'Female', 'Other'].map((g) => (
              <Button
                key={g}
                variant="outline"
                disabled={savingGender}
                onClick={async () => {
                  const ok = await saveGender(() =>
                    api.patch('/student/profile', { gender: g })
                  );
                  if (ok) reload();
                }}
              >
                {g}
              </Button>
            ))}
          </div>
        </div>
      )}

      <div className="role-welcome">
        <div>
          <h2>Your future is full of possibilities.</h2>
          <p>Complete your profile, find recruitment drives that fit, and follow your career journey.</p>
        </div>
        <GraduationCap size={80} />
      </div>

      <StatGrid
        items={[
          { value: `${s.profileCompletion}%`, label: 'Profile Completion', icon: 'profile' },
          { value: s.eligibleJobs, label: 'Eligible Active Jobs', icon: 'jobs' },
          { value: s.applications, label: 'My Applications', icon: 'applications' },
          { value: s.shortlisted, label: 'Shortlisted', icon: 'reports' },
          {
            value: s.selected,
            label: 'Selected Offers',
            icon: 'reports',
            note: `${s.acceptedOffers ?? 0} accepted · Track offers →`,
            to: '/dashboard/status'
          }
        ]}
      />

      <div className="content-grid">
        <Card
          title="Recent Applications"
          action={
            <Link to="/dashboard/status">
              Track all <ArrowRight size={15} style={{ display: 'inline' }} />
            </Link>
          }
        >
          {data.recentApplications?.length ? (
            <div className="list-rows">
              {data.recentApplications.map((a) => (
                <div className="list-row" key={a.id}>
                  <div>
                    <strong>{a.job.title}</strong>
                    <small>
                      {a.job.company.name} · <DateFmt value={a.createdAt} />
                    </small>
                  </div>
                  <Badge value={a.status} />
                </div>
              ))}
            </div>
          ) : (
            <Empty
              title="No applications submitted yet"
              text="Explore your eligible jobs and get started."
            />
          )}
        </Card>

        <Card
          title="Placement Announcements"
          action={<Link to="/dashboard/announcements">See all</Link>}
        >
          {data.announcements?.length ? (
            <div className="list-rows">
              {data.announcements.map((a) => (
                <div className="list-row" key={a.id}>
                  <div>
                    <strong>{a.title}</strong>
                    <small>
                      {a.audience === 'DEPARTMENT_STUDENTS'
                        ? 'Department Coordinator'
                        : 'Placement Admin'}{' '}
                      · <DateFmt value={a.createdAt} />
                    </small>
                    {a.attachmentFileId && <AnnouncementAttachment announcement={a} compact />}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Empty title="No recent announcements" />
          )}
        </Card>
      </div>
    </>
  );
}

// ============================================================================
// 2. STUDENT PROFILE
// ============================================================================
/**
 * Detailed personal and academic view for a student, with profile photo upload
 * and editable contact / social links.
 */
export function StudentProfile() {
  const { data, loading, reload } = useLoad('/student/profile');
  const { execute, message, error, busy } = useAction();
  const [editing, setEditing] = useState(false);
  const [backlogModal, setBacklogModal] = useState(null);

  if (loading) return <Loading />;
  if (!data) return <Notice type="error" message="Student profile unavailable" />;

  const backlogs = data.backlogs || [];
  const activeBacklogsCount = backlogs.filter((b) => b.status === 'ACTIVE').length;
  const clearedBacklogsCount = backlogs.filter((b) => b.status === 'CLEARED').length;

  const backlogFields = [
    { name: 'subjectName', label: 'Subject / Paper Name', required: true },
    { name: 'subjectCode', label: 'Subject Code (Optional)' },
    {
      name: 'semester',
      label: 'Semester',
      type: 'select',
      options: [
        'Semester 1',
        'Semester 2',
        'Semester 3',
        'Semester 4',
        'Semester 5',
        'Semester 6',
        'Semester 7',
        'Semester 8',
        'Other'
      ]
    },
    {
      name: 'status',
      label: 'Backlog Status',
      type: 'select',
      options: [
        { label: 'Active (Standing Arrear)', value: 'ACTIVE' },
        { label: 'Cleared', value: 'CLEARED' }
      ],
      required: true
    },
    { name: 'remarks', label: 'Remarks / Notes (Optional)', type: 'textarea', wide: true }
  ];

  const fields = [
    { name: 'phone', label: 'Phone' },
    {
      name: 'gender',
      label: 'Gender',
      type: 'select',
      options: ['Male', 'Female', 'Other']
    },
    { name: 'about', label: 'About Me', type: 'textarea', wide: true },
    { name: 'linkedin', label: 'LinkedIn URL', type: 'url' },
    { name: 'github', label: 'GitHub URL', type: 'url' },
    { name: 'portfolio', label: 'Portfolio URL', type: 'url' },
    { name: 'twitter', label: 'X / Twitter URL', type: 'url' }
  ];

  return (
    <>
      <PageHeading
        eyebrow="Your professional identity"
        title="Student Profile"
        description="University-managed academic records are protected. Select your Gender and manage your contact links and Backlogs / Arrears details here."
        action={<Button onClick={() => setEditing(true)}>Edit Profile</Button>}
      />

      <Notice message={message} />
      <Notice message={error} type="error" />

      <div className="content-grid">
        <Card title="Student Identity">
          <div className="info-grid">
            <div className="info-pair">
              <small>Full Name</small>
              <strong>{data.user.fullName}</strong>
            </div>
            <div className="info-pair">
              <small>Registration Number</small>
              <strong>{data.registrationNo}</strong>
            </div>
            <div className="info-pair">
              <small>Department</small>
              <strong>{data.department.name}</strong>
            </div>
            <div className="info-pair">
              <small>Programme</small>
              <strong>{data.programme.name}</strong>
            </div>
            <div className="info-pair">
              <small>UG / PG</small>
              <strong>{data.level}</strong>
            </div>
            <div className="info-pair">
              <small>Passing-Out Year</small>
              <strong>{data.passingYear}</strong>
            </div>
            <div className="info-pair">
              <small>Registered Email</small>
              <strong>{data.user.email}</strong>
            </div>
            <div className="info-pair">
              <small>Phone</small>
              <strong>{data.phone || 'Not added'}</strong>
            </div>
            <div className="info-pair">
              <small>Gender</small>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                {['Male', 'Female', 'Other'].map((g) => {
                  const active = data.gender === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        if (active) return;
                        const ok = await execute(() =>
                          api.patch('/student/profile', { gender: g })
                        );
                        if (ok) reload();
                      }}
                      className={active ? 'mini-btn primary' : 'mini-btn'}
                      style={{
                        fontWeight: active ? 700 : 500,
                        cursor: busy ? 'wait' : 'pointer'
                      }}
                    >
                      {active ? `✓ ${g}` : g}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="info-pair">
              <small>Backlogs / Arrears</small>
              <strong style={{ color: activeBacklogsCount > 0 ? '#b91c1c' : '#065f46' }}>
                {activeBacklogsCount > 0
                  ? `${activeBacklogsCount} Active${clearedBacklogsCount > 0 ? ` · ${clearedBacklogsCount} Cleared` : ''}`
                  : `0 Active${clearedBacklogsCount > 0 ? ` (${clearedBacklogsCount} Cleared)` : ' (All Clear)'}`}
              </strong>
            </div>
          </div>
        </Card>

        <Card title="Profile Photo">
          {data.photoFileId ? (
            <div>
              <img
                className="preview-img"
                src={fileUrl(data.photoFileId)}
                alt="Your profile"
                crossOrigin="anonymous"
              />
              <div className="mini-actions" style={{ marginTop: 12 }}>
                <button
                  className="mini-btn danger"
                  onClick={async () => {
                    if (confirm('Remove profile photo?')) {
                      await execute(() => api.delete(`/files/${data.photoFileId}`));
                      reload();
                    }
                  }}
                >
                  Remove Photo
                </button>
              </div>
            </div>
          ) : (
            <Empty title="Add your profile picture" />
          )}
          <FileUpload purpose="photo" label="Upload profile image" onUploaded={reload} />
        </Card>
      </div>

      <Card title="Professional Summary">
        <p style={{ fontSize: 13, lineHeight: 1.9, color: '#627889' }}>
          {data.about || 'Introduce yourself, your interests and the kind of work you want to pursue.'}
        </p>
        <div className="info-grid">
          {[
            ['LinkedIn', data.linkedin],
            ['GitHub', data.github],
            ['Portfolio', data.portfolio],
            ['X / Twitter', data.twitter]
          ]
            .filter((x) => x[1])
            .map(([name, url]) => (
              <div className="info-pair" key={name}>
                <small>{name}</small>
                <a className="file-link" href={url} target="_blank" rel="noreferrer">
                  Visit Link <ExternalLink size={15} />
                </a>
              </div>
            ))}
        </div>
      </Card>

      <Card
        title="Backlogs / Arrears"
        action={
          <Button icon={PlusCircle} onClick={() => setBacklogModal({ status: 'ACTIVE' })}>
            Add Backlog / Arrear
          </Button>
        }
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 14
          }}
        >
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <span
              className="resume-meta-pill"
              style={
                activeBacklogsCount > 0
                  ? { background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca', fontWeight: 700 }
                  : { background: '#ecfdf5', color: '#065f46', border: '1px solid #a7f3d0', fontWeight: 700 }
              }
            >
              Standing Active Backlogs: {activeBacklogsCount}
            </span>
            <span
              className="resume-meta-pill"
              style={{ background: '#f8fafc', color: '#334155', border: '1px solid #cbd5e1', fontWeight: 600 }}
            >
              Cleared Arrears: {clearedBacklogsCount}
            </span>
          </div>
          <small className="muted">
            Displayed on your profile & resume. Only you can add, edit, or delete backlog entries.
          </small>
        </div>

        {backlogs.length > 0 ? (
          <DataTable
            rows={backlogs}
            columns={[
              {
                key: 'subjectName',
                label: 'Subject / Paper',
                render: (r) => (
                  <div>
                    <strong style={{ color: '#0f233a' }}>{r.subjectName}</strong>
                    {r.subjectCode && (
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>Code: {r.subjectCode}</div>
                    )}
                  </div>
                )
              },
              { key: 'semester', label: 'Semester', render: (r) => r.semester || '—' },
              { key: 'status', label: 'Status', render: (r) => <Badge value={r.status} /> },
              { key: 'remarks', label: 'Remarks', render: (r) => r.remarks || '—' },
              {
                key: 'id',
                label: 'Manage',
                render: (r) => (
                  <div className="mini-actions">
                    <button className="mini-btn" onClick={() => setBacklogModal(r)}>
                      Edit
                    </button>
                    <button
                      className="mini-btn danger"
                      disabled={busy}
                      onClick={async () => {
                        if (confirm(`Delete backlog entry "${r.subjectName}"?`)) {
                          const ok = await execute(() => api.delete(`/student/backlogs/${r.id}`));
                          if (ok) reload();
                        }
                      }}
                    >
                      Delete
                    </button>
                  </div>
                )
              }
            ]}
          />
        ) : (
          <div
            style={{
              padding: '16px 18px',
              borderRadius: 10,
              background: '#ecfdf5',
              border: '1px solid #a7f3d0',
              color: '#065f46',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 13.5,
              fontWeight: 600
            }}
          >
            <CheckCircle2 size={18} color="#059669" />
            <span>Zero Backlogs / Arrears — No active or cleared arrear entries added.</span>
          </div>
        )}
      </Card>

      {editing && (
        <Modal title="Edit Student Profile" onClose={() => setEditing(false)}>
          <CrudForm
            fields={fields}
            initial={data}
            onSave={(v) => api.patch('/student/profile', v)}
            onClose={(ok) => {
              setEditing(false);
              if (ok) reload();
            }}
          />
        </Modal>
      )}

      {backlogModal && (
        <Modal
          title={backlogModal.id ? 'Edit Backlog / Arrear Entry' : 'Add Backlog / Arrear Entry'}
          onClose={() => setBacklogModal(null)}
        >
          <CrudForm
            fields={backlogFields}
            initial={backlogModal}
            onSave={(v) =>
              backlogModal.id
                ? api.patch(`/student/backlogs/${backlogModal.id}`, v)
                : api.post('/student/backlogs', v)
            }
            onClose={(ok) => {
              setBacklogModal(null);
              if (ok) reload();
            }}
          />
        </Modal>
      )}
    </>
  );
}

// ============================================================================
// 3. STUDENT PORTFOLIO COLLECTIONS
// ============================================================================
/**
 * Configuration registry for different student portfolio sub-collections.
 */
const collectionConfig = {
  education: {
    title: 'Academic Qualifications',
    description: 'Record your 10th, 12th, UG or PG academic qualifications.',
    label: 'qualification',
    fields: [
      {
        name: 'qualification',
        label: 'Qualification',
        type: 'select',
        options: ['10th Standard', '12th Standard', 'UG', 'PG'],
        required: true
      },
      { name: 'institution', label: 'Institution', required: true },
      { name: 'board', label: 'Board / University', required: true },
      { name: 'passingYear', label: 'Year of Passing', type: 'number', required: true },
      { name: 'score', label: 'Percentage / CGPA value', type: 'number', step: '0.01', required: true },
      { name: 'scale', label: 'Scale', type: 'select', options: ['Percentage', 'CGPA 10', 'CGPA 4'], required: true }
    ],
    summary: (r) => `${r.institution} · ${r.passingYear} · ${r.score} (${r.scale})`
  },
  skills: {
    title: 'Skills',
    description: 'Add technical and professional skills to your career portfolio.',
    label: 'name',
    fields: [
      { name: 'name', label: 'Skill Name', required: true }
    ],
    summary: (r) => r.name
  },
  projects: {
    title: 'My Projects',
    description: 'Showcase academic and personal projects, technologies and GitHub links.',
    label: 'title',
    fields: [
      { name: 'title', label: 'Project Title', required: true },
      { name: 'description', label: 'Description', type: 'textarea', wide: true, required: true },
      { name: 'technologies', label: 'Technology Stack (Optional)' },
      { name: 'github', label: 'GitHub Repository URL', type: 'url' },
      { name: 'liveUrl', label: 'Live Project URL', type: 'url' }
    ],
    summary: (r) => (r.technologies ? `${r.technologies} · ${r.description}` : r.description)
  },
  internships: {
    title: 'Internships',
    description: 'Document your professional and internship experience.',
    label: 'companyName',
    fields: [
      { name: 'companyName', label: 'Company Name', required: true },
      { name: 'domain', label: 'Internship Domain', required: true },
      { name: 'startDate', label: 'Start Date', type: 'date', required: true },
      { name: 'endDate', label: 'End Date', type: 'date', required: true },
      { name: 'description', label: 'Work Description', type: 'textarea', wide: true, required: true }
    ],
    summary: (r) => `${r.domain} · ${new Date(r.startDate).toLocaleDateString('en-IN')} – ${new Date(r.endDate).toLocaleDateString('en-IN')}`
  },
  experiences: {
    title: 'Work Experience',
    description: 'Add full-time, part-time, freelance, or contract work experience to your placement profile.',
    label: 'role',
    fields: [
      { name: 'companyName', label: 'Company / Organization Name', required: true },
      { name: 'role', label: 'Job Role / Designation', required: true },
      {
        name: 'employmentType',
        label: 'Employment Type',
        type: 'select',
        options: ['Full-time', 'Part-time', 'Freelance', 'Contract']
      },
      { name: 'location', label: 'Location' },
      { name: 'startDate', label: 'Start Date', type: 'date', required: true },
      { name: 'endDate', label: 'End Date (leave blank if currently working)', type: 'date' },
      { name: 'currentlyWorking', label: 'Currently Working Here', type: 'checkbox' },
      { name: 'description', label: 'Work Description & Key Contributions', type: 'textarea', wide: true, required: true }
    ],
    summary: (r) => {
      const start = new Date(r.startDate).toLocaleDateString('en-IN');
      const end = r.currentlyWorking || !r.endDate ? 'Present' : new Date(r.endDate).toLocaleDateString('en-IN');
      const meta = [r.companyName, r.employmentType, r.location].filter(Boolean).join(' · ');
      return `${meta} · ${start} – ${end}`;
    }
  },
  certificates: {
    title: 'Certifications',
    description: 'Record courses and certifications, with optional supporting document uploads.',
    label: 'title',
    fields: [
      { name: 'title', label: 'Certificate / Course Title', required: true },
      { name: 'issuer', label: 'Issuing Organization', required: true },
      { name: 'year', label: 'Year', type: 'number', required: true }
    ],
    summary: (r) => `${r.issuer} · ${r.year}`
  }
};

/**
 * Generic collection manager component used for education, skills, projects,
 * internships, and certificates.
 */
export function StudentCollection({ kind }) {
  const config = collectionConfig[kind];
  const { data, loading, reload } = useLoad(`/student/${kind}`);
  const [modal, setModal] = useState(null);
  const [fileId, setFileId] = useState(null);
  const { execute, message, error } = useAction();

  return (
    <>
      <PageHeading
        eyebrow="Career portfolio"
        title={config.title}
        description={config.description}
        action={
          <Button
            icon={PlusCircle}
            onClick={() => {
              setFileId(null);
              setModal({});
            }}
          >
            Add {kind === 'education' ? 'Qualification' : kind === 'skills' ? 'Skill' : 'Record'}
          </Button>
        }
      />

      <Notice message={message} />
      <Notice message={error} type="error" />

      {loading ? (
        <Loading />
      ) : (
        <Card>
          {kind === 'skills' ? (
            <div>
              {data.map((r) => (
                <span key={r.id} className="tag">
                  {r.name}{' '}
                  <button
                    aria-label={`Remove ${r.name}`}
                    onClick={async () => {
                      if (confirm('Remove skill?')) {
                        await execute(() => api.delete(`/student/skills/${r.id}`));
                        reload();
                      }
                    }}
                  >
                    ×
                  </button>
                </span>
              ))}
              {!data.length && <Empty title="No skills added yet" />}
            </div>
          ) : (
            <div className="list-rows">
              {data.map((r) => (
                <div className="list-row" key={r.id}>
                  <div style={{ maxWidth: '75%' }}>
                    <strong>{r[config.label]}</strong>
                    <small style={{ whiteSpace: 'normal' }}>{config.summary(r)}</small>
                    {r.fileId && (
                      <a href={fileUrl(r.fileId)} className="file-link">
                        View Certificate <ExternalLink size={13} />
                      </a>
                    )}
                  </div>
                  <div className="mini-actions">
                    <button
                      className="mini-btn"
                      onClick={() => {
                        setFileId(r.fileId || null);
                        setModal(r);
                      }}
                    >
                      Edit
                    </button>
                    <button
                      className="mini-btn danger"
                      onClick={async () => {
                        if (confirm('Delete this record?')) {
                          await execute(() => api.delete(`/student/${kind}/${r.id}`));
                          reload();
                        }
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
              {!data.length && <Empty title={`No ${config.title.toLowerCase()} yet`} />}
            </div>
          )}
        </Card>
      )}

      {modal && (
        <Modal title={`${modal.id ? 'Edit' : 'Add'} ${config.title}`} onClose={() => setModal(null)}>
          <CrudForm
            fields={config.fields}
            initial={
              modal.id && (kind === 'internships' || kind === 'experiences')
                ? {
                  ...modal,
                  startDate: modal.startDate?.slice(0, 10) || '',
                  endDate: modal.endDate ? modal.endDate.slice(0, 10) : ''
                }
                : modal
            }
            onSave={(v) =>
              modal.id
                ? api.patch(`/student/${kind}/${modal.id}`, {
                  ...v,
                  ...(kind === 'certificates' ? { fileId } : {})
                })
                : api.post(`/student/${kind}`, {
                  ...v,
                  ...(kind === 'certificates' ? { fileId } : {})
                })
            }
            onClose={(ok) => {
              setModal(null);
              if (ok) reload();
            }}
          />

          {kind === 'certificates' && (
            <div>
              <p className="muted" style={{ fontSize: 12 }}>
                Optional certificate file (PDF / JPEG / PNG)
              </p>
              <FileUpload purpose="certificate" onUploaded={(x) => setFileId(x.id)} />
              {fileId && (
                <Notice message="Document uploaded and ready to attach when you save the certificate details." />
              )}
            </div>
          )}
        </Modal>
      )}
    </>
  );
}

// ============================================================================
// 4. RESUME MANAGER
// ============================================================================
/**
 * View and upload manager for student resumes.
 */
export function ResumeManager() {
  const { data, loading, reload } = useLoad('/student/resumes');
  const { execute, message, error } = useAction();

  return (
    <>
      <PageHeading
        eyebrow="Career documents"
        title="Resume Manager"
        description="Upload a primary resume in PDF, DOC or DOCX format (up to 10 MB)."
      />

      <Notice message={message} />
      <Notice message={error} type="error" />

      <Card title="Upload / Replace Your Primary Resume">
        <FileUpload purpose="resume" onUploaded={reload} />
        <p className="muted" style={{ fontSize: 12 }}>
          When you upload a new resume, it becomes your primary resume. Past application
          attachments are retained for recruitment history.
        </p>
      </Card>

      <Card title="Resume History">
        {loading ? (
          <Loading />
        ) : data.length ? (
          <div className="list-rows">
            {data.map((r) => (
              <div className="list-row" key={r.id}>
                <div>
                  <strong>
                    <FileText size={17} style={{ display: 'inline', marginRight: 8 }} />{' '}
                    {r.file?.originalName || 'Resume document'}
                  </strong>
                  <small>
                    {r.file?.size ? `${(r.file.size / 1024).toFixed(1)} KB · ` : ''}
                    Uploaded <DateFmt value={r.createdAt} /> ·{' '}
                    {r.isPrimary ? 'Active primary resume' : 'Previous resume'}
                  </small>
                </div>
                <div className="mini-actions">
                  {r.isPrimary && <Badge value="Active" />}
                  <a className="mini-btn" href={fileUrl(r.fileId)} target="_blank" rel="noreferrer">
                    Download / View
                  </a>
                  <button
                    className="mini-btn danger"
                    onClick={async () => {
                      if (
                        confirm(
                          'Delete this resume? Resumes attached to applications cannot be deleted.'
                        )
                      ) {
                        await execute(() => api.delete(`/files/${r.fileId}`));
                        reload();
                      }
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Empty
            title="No resume uploaded"
            text="Upload a resume to start applying for placement opportunities."
          />
        )}
      </Card>
    </>
  );
}

// ============================================================================
// 5. ELIGIBLE CAMPUS JOBS
// ============================================================================
const appStatusLabel = {
  APPLIED: 'Applied',
  SHORTLISTED: 'Shortlisted',
  SELECTED: 'Selected',
  REJECTED: 'Not Selected'
};

function formatPackage(j) {
  if (j.salaryMin == null && j.salaryMax == null) return 'Competitive';
  if (j.salaryMin != null && j.salaryMax != null) {
    return `${j.salaryMin} – ${j.salaryMax} ${j.salaryUnit || 'LPA'}`;
  }
  return `${j.salaryMin ?? j.salaryMax} ${j.salaryUnit || 'LPA'}`;
}

/**
 * Catalog of jobs that match the candidate's academic eligibility criteria.
 */
export function StudentJobs() {
  const { data, loading, error } = useLoad('/student/jobs');
  const [filter, setFilter] = useState('ALL');

  const now = Date.now();
  const allJobs = data || [];
  const appliedCount = allJobs.filter((j) => j.applied).length;
  const openCount = allJobs.filter((j) => !j.applied && new Date(j.deadline).getTime() >= now).length;
  const closedCount = allJobs.filter((j) => new Date(j.deadline).getTime() < now).length;

  const visibleJobs = allJobs.filter((j) => {
    if (filter === 'OPEN') return !j.applied && new Date(j.deadline).getTime() >= now;
    if (filter === 'CLOSED') return new Date(j.deadline).getTime() < now;
    if (filter === 'APPLIED') return j.applied;
    return true;
  });

  return (
    <>
      <PageHeading
        eyebrow="Opportunities matched for you"
        title="Eligible Campus Jobs"
        description="Only active, administrator-approved jobs that match your department, programme and batch."
      />

      <Notice message={error} type="error" />

      {loading ? (
        <Loading />
      ) : (
        <>
          {allJobs.length > 0 && (
            <div className="job-filter-bar">
              {[
                { key: 'ALL', label: 'All Opportunities', count: allJobs.length },
                { key: 'OPEN', label: 'Open to Apply', count: openCount },
                { key: 'CLOSED', label: 'Deadline Passed / Closed', count: closedCount },
                { key: 'APPLIED', label: 'Applied', count: appliedCount }
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={`job-filter-pill ${filter === tab.key ? 'active' : ''}`}
                  onClick={() => setFilter(tab.key)}
                >
                  {tab.label}
                  <span className="pill-count">{tab.count}</span>
                </button>
              ))}
            </div>
          )}

          {visibleJobs.length > 0 ? (
            <div className="job-drive-grid">
              {visibleJobs.map((j) => {
                const isApplied = Boolean(j.applied);
                const isExpired = new Date(j.deadline).getTime() < now;
                const statusText = appStatusLabel[j.myApplication?.status] || 'Applied';
                const skills = Array.isArray(j.skills) ? j.skills.filter(Boolean) : [];
                const daysLeft = Math.ceil((new Date(j.deadline).getTime() - now) / 86400000);
                const deadlineSoon = !isApplied && !isExpired && daysLeft >= 0 && daysLeft <= 5;

                return (
                  <article
                    key={j.id}
                    className={`job-drive-card ${isApplied ? 'is-applied' : isExpired ? 'is-closed' : ''}`}
                  >
                    <div
                      className="job-drive-accent"
                      style={isExpired && !isApplied ? { background: '#ef4444' } : undefined}
                    />
                    <div className="job-drive-body">
                      <div className="job-drive-header">
                        <div className="job-drive-brand">
                          <div className="job-drive-logo">
                            {j.company.logoFileId ? (
                              <img
                                src={fileUrl(j.company.logoFileId)}
                                alt={`${j.company.name} logo`}
                                crossOrigin="anonymous"
                              />
                            ) : (
                              <BriefcaseBusiness size={24} />
                            )}
                          </div>
                          <div className="job-drive-title-group">
                            <h3 className="job-drive-title">{j.title}</h3>
                            <div className="job-drive-company">
                              <Building2 size={13} />
                              <span>{j.company.name}</span>
                            </div>
                          </div>
                        </div>

                        {isApplied ? (
                          <span className="job-status-pill applied">
                            <CheckCircle2 size={13} /> {statusText}
                          </span>
                        ) : isExpired ? (
                          <span
                            className="job-status-pill closed"
                            style={{
                              background: '#fef2f2',
                              color: '#b91c1c',
                              border: '1px solid #fecaca',
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5
                            }}
                          >
                            <AlertCircle size={13} /> Deadline Passed / Closed
                          </span>
                        ) : (
                          <span className="job-status-pill open">{j.jobType}</span>
                        )}
                      </div>

                      <div className="job-meta-grid">
                        <div className="job-meta-item" title={j.location}>
                          <MapPin size={14} color="#167d8d" style={{ flexShrink: 0 }} />
                          <span>{j.location}</span>
                        </div>
                        <div className="job-meta-item" title={`${j.workMode} · ${j.jobType}`}>
                          <Laptop size={14} color="#167d8d" style={{ flexShrink: 0 }} />
                          <span>
                            {j.workMode} · {j.jobType}
                          </span>
                        </div>
                        <div className="job-meta-item package" title="Compensation Package">
                          <IndianRupee size={14} style={{ flexShrink: 0 }} />
                          <span>{formatPackage(j)}</span>
                        </div>
                        <div className="job-meta-item" title="Number of Openings">
                          <Users size={14} color="#167d8d" style={{ flexShrink: 0 }} />
                          <span>Openings: <strong>{j.openings ?? 0}</strong></span>
                        </div>
                        <div
                          className={`job-meta-item ${deadlineSoon ? 'deadline-soon' : isExpired ? 'deadline-expired' : ''}`}
                          title="Application Deadline"
                          style={isExpired ? { color: '#b91c1c', fontWeight: 600 } : undefined}
                        >
                          <CalendarClock
                            size={14}
                            color={isExpired ? '#dc2626' : undefined}
                            style={{ flexShrink: 0 }}
                          />
                          <span>
                            {isExpired ? (
                              <>Closed: <DateFmt value={j.deadline} /></>
                            ) : (
                              <>Due <DateFmt value={j.deadline} /></>
                            )}
                          </span>
                        </div>
                      </div>

                      {skills.length > 0 && (
                        <div className="job-skills-row">
                          {skills.slice(0, 4).map((s) => (
                            <span key={s} className="job-skill-chip">
                              {s}
                            </span>
                          ))}
                          {skills.length > 4 && (
                            <span className="job-skill-chip">+{skills.length - 4} more</span>
                          )}
                        </div>
                      )}

                      {j.attachmentFileId && (
                        <div style={{ marginTop: 10, marginBottom: 4 }}>
                          <JobAttachment job={j} compact={true} />
                        </div>
                      )}

                      <div className="job-drive-footer">
                        {isApplied ? (
                          <div className="job-applied-strip">
                            <div className="job-applied-note">
                              <CheckCircle2 size={15} />
                              <span>
                                Applied on <DateFmt value={j.myApplication?.createdAt} />
                              </span>
                            </div>
                            <div className="job-applied-actions">
                              <Link
                                to={`/dashboard/apply/${j.id}`}
                                className="btn btn-outline"
                                style={{ padding: '9px 14px', fontSize: 13 }}
                              >
                                View Details
                              </Link>
                              <Link
                                to="/dashboard/status"
                                className="btn btn-primary"
                                style={{ padding: '9px 14px', fontSize: 13 }}
                              >
                                Track Status <ArrowRight size={15} />
                              </Link>
                            </div>
                          </div>
                        ) : isExpired ? (
                          <div
                            className="job-applied-strip"
                            style={{
                              background: '#fef2f2',
                              border: '1px solid #fee2e2',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              width: '100%',
                              padding: '10px 14px'
                            }}
                          >
                            <div className="job-applied-note" style={{ color: '#b91c1c' }}>
                              <AlertCircle size={15} color="#dc2626" />
                              <span style={{ fontWeight: 600 }}>
                                Applications Closed
                              </span>
                            </div>
                            <div className="job-applied-actions">
                              <Link
                                to={`/dashboard/apply/${j.id}`}
                                className="btn btn-outline"
                                style={{
                                  padding: '7px 12px',
                                  fontSize: 12.5,
                                  borderColor: '#fca5a5',
                                  color: '#991b1b'
                                }}
                              >
                                View Details
                              </Link>
                            </div>
                          </div>
                        ) : (
                          <Link
                            to={`/dashboard/apply/${j.id}`}
                            className="btn btn-primary"
                            style={{ width: '100%', justifyContent: 'center' }}
                          >
                            View Details & Apply <ArrowRight size={17} />
                          </Link>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <Empty
              title={
                filter === 'APPLIED'
                  ? 'You have not applied to any jobs yet'
                  : filter === 'OPEN'
                    ? 'No open jobs available to apply right now'
                    : filter === 'CLOSED'
                      ? 'No closed recruitment drives'
                      : 'No currently eligible jobs'
              }
              text={
                filter === 'ALL'
                  ? 'New opportunities will appear when companies publish approved drives that match your academic details.'
                  : 'Switch tabs above to view other placement drives.'
              }
            />
          )}
        </>
      )}
    </>
  );
}

// ============================================================================
// 6. APPLY FOR JOB
// ============================================================================
/**
 * View detailed job specifications and submit application with an optional cover letter.
 */
export function ApplyJob() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const { data, loading, error } = useLoad(`/student/jobs/${jobId}`);
  const [coverLetter, setCoverLetter] = useState('');
  const [genderChoice, setGenderChoice] = useState('');
  const [showCompany, setShowCompany] = useState(false);
  const { execute, message, error: saveError, busy } = useAction();

  if (loading) return <Loading />;
  if (error) return <Notice type="error" message={error} />;

  const isApplied = Boolean(data.applied);
  const isExpired = new Date(data.deadline).getTime() < Date.now();
  const skills = Array.isArray(data.skills) ? data.skills.filter(Boolean) : [];
  const company = data.company || {};

  return (
    <>
      <PageHeading
        eyebrow="Campus recruitment"
        title={data.title}
        description={`${company.name} · ${data.location} · ${data.jobType}`}
        action={
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Button variant="outline" icon={Building2} onClick={() => setShowCompany(true)}>
              Company Details
            </Button>
            <Link to="/dashboard/companies" className="btn btn-outline">
              <ArrowLeft size={16} /> Back to Jobs
            </Link>
          </div>
        }
      />

      {isExpired && !isApplied && (
        <div
          style={{
            background: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: 12,
            padding: '16px 20px',
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            color: '#991b1b'
          }}
        >
          <AlertCircle size={26} color="#dc2626" style={{ flexShrink: 0 }} />
          <div>
            <strong style={{ fontSize: 15, display: 'block', color: '#991b1b', marginBottom: 2 }}>
              Deadline Passed / Closed
            </strong>
            <span style={{ fontSize: 13, color: '#7f1d1d' }}>
              The application deadline for this recruitment drive closed on{' '}
              <strong>
                <DateFmt value={data.deadline} />
              </strong>
              . New applications are no longer accepted for this position.
            </span>
          </div>
        </div>
      )}

      <div className="content-grid">
        <Card title="Job Description">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              padding: '12px 14px',
              marginBottom: 16,
              borderRadius: 12,
              background: '#f6f9fc',
              border: '1px solid #e3ebf3'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
              <div className="job-drive-logo" style={{ width: 46, height: 46 }}>
                {company.logoFileId ? (
                  <img
                    src={fileUrl(company.logoFileId)}
                    alt={`${company.name} logo`}
                    crossOrigin="anonymous"
                  />
                ) : (
                  <Building2 size={22} />
                )}
              </div>
              <div style={{ minWidth: 0 }}>
                <strong style={{ display: 'block', fontSize: 15, color: '#0f233a' }}>
                  {company.name}
                </strong>
                <small className="muted" style={{ fontSize: 12 }}>
                  {company.industry || 'Recruiting Partner'}
                  {company.employeeSize ? ` · ${company.employeeSize} employees` : ''}
                </small>
              </div>
            </div>
            <button
              type="button"
              className="mini-btn"
              onClick={() => setShowCompany(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Building2 size={14} /> Company Details
            </button>
          </div>

          <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.9, fontSize: 13.5, color: '#475569' }}>
            {data.description}
          </p>

          <JobAttachment job={data} />

          <div className="info-grid">
            <div className="info-pair">
              <small>Salary Range</small>
              <strong>{formatPackage(data)}</strong>
            </div>
            <div className="info-pair">
              <small>Number of Openings</small>
              <strong>{data.openings ?? 0}</strong>
            </div>
            <div className="info-pair">
              <small>Work Mode</small>
              <strong>{data.workMode}</strong>
            </div>
            <div className="info-pair">
              <small>Work Location</small>
              <strong>{data.location || 'Not specified'}</strong>
            </div>
            <div className="info-pair">
              <small>Application Deadline</small>
              <strong style={{ color: isExpired ? '#b91c1c' : undefined }}>
                <DateFmt value={data.deadline} />
                {isExpired && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: 11,
                      fontWeight: 700,
                      background: '#fef2f2',
                      color: '#b91c1c',
                      border: '1px solid #fecaca',
                      padding: '2px 8px',
                      borderRadius: 999,
                      marginLeft: 6
                    }}
                  >
                    <AlertCircle size={11} /> Deadline Passed / Closed
                  </span>
                )}
              </strong>
            </div>
          </div>
          {skills.length > 0 && (
            <div style={{ marginTop: 14 }}>
              <small className="muted" style={{ display: 'block', marginBottom: 8 }}>
                Required Skills
              </small>
              <div className="job-skills-row" style={{ marginBottom: 0 }}>
                {skills.map((s) => (
                  <span key={s} className="job-skill-chip">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card title={isApplied ? 'Application Status' : isExpired ? 'Application Closed' : 'Submit Your Application'}>
          {isApplied ? (
            <div className="job-applied-box">
              <CheckCircle2 size={44} color="#0e9f6e" style={{ margin: '0 auto' }} />
              <h3>Already Applied</h3>
              <div style={{ margin: '10px 0 12px' }}>
                <Badge value={data.myApplication?.status || 'APPLIED'} />
              </div>
              <p>
                You submitted your application for <strong>{data.title}</strong> at{' '}
                <strong>{company.name}</strong> on{' '}
                <strong>
                  <DateFmt value={data.myApplication?.createdAt} />
                </strong>
                . You cannot apply to the same job posting twice.
              </p>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                <Link to="/dashboard/status" className="btn btn-primary">
                  Track Application Status <ArrowRight size={16} />
                </Link>
                <Link to="/dashboard/companies" className="btn btn-outline">
                  Browse Other Jobs
                </Link>
              </div>
            </div>
          ) : isExpired ? (
            <div className="job-applied-box" style={{ background: '#fef2f2', borderColor: '#fee2e2' }}>
              <AlertCircle size={44} color="#dc2626" style={{ margin: '0 auto' }} />
              <h3 style={{ color: '#991b1b' }}>Application Window Closed</h3>
              <div style={{ margin: '10px 0 12px' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '4px 12px',
                    borderRadius: 999,
                    background: '#fee2e2',
                    color: '#991b1b',
                    fontWeight: 700,
                    fontSize: 12
                  }}
                >
                  <AlertCircle size={13} /> Deadline Passed / Closed
                </span>
              </div>
              <p style={{ color: '#7f1d1d' }}>
                The application deadline for <strong>{data.title}</strong> at <strong>{company.name}</strong> was{' '}
                <strong>
                  <DateFmt value={data.deadline} />
                </strong>
                . You can no longer submit a new application for this position.
              </p>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                <Link to="/dashboard/companies" className="btn btn-primary">
                  Browse Active Campus Jobs
                </Link>
              </div>
            </div>
          ) : (
            <>
              <p className="muted" style={{ fontSize: 12.5 }}>
                Your active primary resume will be attached automatically. You can have a maximum of
                two confirmed selected offers.
              </p>
              {!data.studentGender && (
                <label className="form-field" style={{ marginBottom: 12 }}>
                  <span>
                    Gender <em>*</em>
                  </span>
                  <select
                    value={genderChoice}
                    onChange={(e) => setGenderChoice(e.target.value)}
                    required
                  >
                    <option value="">Choose Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </label>
              )}
              <label className="form-field">
                <span>Cover Letter (Optional)</span>
                <textarea
                  rows={7}
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  placeholder="Briefly introduce yourself and your interest in this position..."
                />
              </label>
              <Notice message={saveError} type="error" />
              <Notice message={message} />
              <Button
                disabled={busy || (!data.studentGender && !genderChoice)}
                onClick={async () => {
                  if (!data.studentGender && !genderChoice) return;
                  if (!confirm('Submit your application?')) return;
                  const r = await execute(() =>
                    api.post(`/student/jobs/${jobId}/apply`, {
                      coverLetter,
                      ...(!data.studentGender && genderChoice ? { gender: genderChoice } : {})
                    })
                  );
                  if (r) navigate('/dashboard/status');
                }}
              >
                {busy ? 'Submitting...' : 'Submit Application'} <ArrowRight size={16} />
              </Button>
            </>
          )}
        </Card>
      </div>

      {showCompany && (
        <CompanyProfileModal company={company} onClose={() => setShowCompany(false)} />
      )}
    </>
  );
}

// ============================================================================
// 7. APPLICATION TRACKING
// ============================================================================
/**
 * Track status and timeline milestones for all submitted student applications.
 */
export function ApplicationTracking() {
  const { data, loading, reload } = useLoad('/student/applications');
  const [selected, setSelected] = useState(null);
  const [responseNotes, setResponseNotes] = useState({});
  const [signedDrafts, setSignedDrafts] = useState({});
  const [uploadingOfferId, setUploadingOfferId] = useState(null);
  const [signedErrors, setSignedErrors] = useState({});
  const { execute, message, error, busy } = useAction();

  async function handleSignedOfferUpload(appId, e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setSignedErrors((prev) => ({
        ...prev,
        [appId]: 'Please upload your signed offer letter in PDF (.pdf) format only.'
      }));
      return;
    }

    setSignedErrors((prev) => ({ ...prev, [appId]: '' }));
    setUploadingOfferId(appId);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const r = await api.post('/files/upload/signed_offer_letter', fd);
      const prevDraft = signedDrafts[appId];
      if (prevDraft?.id && prevDraft.id !== r.data.id) {
        api.delete(`/files/${prevDraft.id}`).catch(() => {});
      }
      setSignedDrafts((prev) => ({
        ...prev,
        [appId]: { id: r.data.id, originalName: r.data.originalName || file.name }
      }));
    } catch (err) {
      setSignedErrors((prev) => ({
        ...prev,
        [appId]: errorText(err)
      }));
    } finally {
      setUploadingOfferId(null);
    }
  }

  async function removeSignedDraft(appId) {
    const draft = signedDrafts[appId];
    setSignedDrafts((prev) => {
      const next = { ...prev };
      delete next[appId];
      return next;
    });
    if (draft?.id) {
      api.delete(`/files/${draft.id}`).catch(() => {});
    }
  }

  async function respondOffer(app, decision) {
    const draft = signedDrafts[app.id];
    if (decision === 'ACCEPTED' && !draft?.id) {
      setSignedErrors((prev) => ({
        ...prev,
        [app.id]:
          'Download your offer letter, sign it, and upload the signed PDF above before clicking Accept Offer.'
      }));
      return;
    }

    const label = decision === 'ACCEPTED' ? 'ACCEPT this job offer' : 'DECLINE this job offer';
    const extra =
      decision === 'DECLINED'
        ? ' Declining will free this slot in your 2-offer placement limit.'
        : ' Your uploaded signed offer letter PDF will be submitted to the company and university.';
    if (!confirm(`Are you sure you want to ${label}?${extra}`)) return;

    const r = await execute(() =>
      api.post(`/student/applications/${app.id}/respond-offer`, {
        decision,
        note: responseNotes[app.id] || '',
        ...(decision === 'ACCEPTED' && draft?.id
          ? { signedOfferLetterFileId: draft.id }
          : {})
      })
    );
    if (r) {
      setResponseNotes((prev) => ({ ...prev, [app.id]: '' }));
      setSignedDrafts((prev) => {
        const next = { ...prev };
        delete next[app.id];
        return next;
      });
      setSignedErrors((prev) => ({ ...prev, [app.id]: '' }));
      if (selected?.id === app.id) {
        setSelected((prev) => (prev ? { ...prev, ...r } : null));
      }
      reload();
    }
  }

  const offers = (data || []).filter((a) => a.status === 'SELECTED');

  return (
    <>
      <PageHeading
        eyebrow="Your recruitment journey"
        title="Application Tracking & Offers"
        description="Follow every application from submission to shortlist, download & sign offer letters, and upload your signed PDF to accept offers."
      />

      <Notice message={message} />
      <Notice message={error} type="error" />

      {offers.length > 0 && !loading && (
        <Card title="Selected Placement Offers">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {offers.map((a) => {
              const offerStatus = a.offerStatus || 'PENDING';
              const hasLetter = Boolean(a.offerLetterFileId);
              const draft = signedDrafts[a.id];
              const isUploading = uploadingOfferId === a.id;
              const uploadErr = signedErrors[a.id];
              return (
                <div
                  key={a.id}
                  style={{
                    padding: '16px 18px',
                    borderRadius: 12,
                    border:
                      offerStatus === 'ACCEPTED'
                        ? '1.5px solid #86efac'
                        : offerStatus === 'DECLINED'
                          ? '1.5px solid #fecaca'
                          : '1.5px solid #bae6fd',
                    background:
                      offerStatus === 'ACCEPTED'
                        ? '#f0fdf4'
                        : offerStatus === 'DECLINED'
                          ? '#fef2f2'
                          : '#f0f9ff',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 10
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: 16, color: '#0f233a', display: 'block' }}>
                        {a.job.title} — {a.job.company.name}
                      </strong>
                      <small className="muted">
                        Selected on <DateFmt value={a.selectedAt || a.createdAt} />
                      </small>
                    </div>
                    <Badge
                      value={
                        offerStatus === 'ACCEPTED'
                          ? 'OFFER ACCEPTED'
                          : offerStatus === 'DECLINED'
                            ? 'OFFER DECLINED'
                            : hasLetter
                              ? 'OFFER LETTER RECEIVED'
                              : 'AWAITING OFFER LETTER'
                      }
                    />
                  </div>

                  {hasLetter ? (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 10,
                        padding: '10px 14px',
                        borderRadius: 10,
                        background: '#ffffff',
                        border: '1px solid #cbd5e1'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <FileText size={18} color="#0e7490" />
                        <div>
                          <strong style={{ fontSize: 13.5, color: '#0f233a', display: 'block' }}>
                            {a.offerLetterName || 'Official Offer Letter'}
                          </strong>
                          {a.offerUploadedAt && (
                            <small className="muted">
                              Uploaded on <DateFmt value={a.offerUploadedAt} />
                            </small>
                          )}
                        </div>
                      </div>
                      <div className="mini-actions" style={{ display: 'flex', gap: 8 }}>
                        <a
                          className="mini-btn"
                          href={fileUrl(a.offerLetterFileId, true)}
                          target="_blank"
                          rel="noreferrer"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, textDecoration: 'none' }}
                        >
                          <ExternalLink size={13} /> Preview Offer Letter
                        </a>
                        <a
                          className="mini-btn primary"
                          href={fileUrl(a.offerLetterFileId)}
                          download
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, textDecoration: 'none' }}
                        >
                          <Download size={13} /> Download Offer Letter
                        </a>
                      </div>
                    </div>
                  ) : (
                    <div
                      style={{
                        padding: '10px 14px',
                        borderRadius: 10,
                        background: '#fffbeb',
                        border: '1px solid #fde68a',
                        color: '#92400e',
                        fontSize: 13,
                        fontWeight: 500
                      }}
                    >
                      ⏳ Congratulations on being selected! The company has not uploaded your official Offer Letter yet. Once uploaded, you will be able to download it, sign it, upload the signed PDF, and click <strong>Accept Offer</strong>.
                    </div>
                  )}

                  {offerStatus === 'PENDING' && hasLetter && (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                        paddingTop: 6
                      }}
                    >
                      <div
                        style={{
                          padding: '12px 14px',
                          borderRadius: 10,
                          background: '#ffffff',
                          border: draft?.id ? '1.5px solid #86efac' : '1.5px dashed #0284c7',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                          <div>
                            <strong style={{ fontSize: 13, color: '#0f233a', display: 'block' }}>
                              Step 2: Upload Signed Offer Letter (PDF Required to Accept)
                            </strong>
                            <small className="muted">
                              Download &amp; print the offer letter above, sign it, scan as PDF, and upload here.
                            </small>
                          </div>
                          {draft?.id && (
                            <span
                              style={{
                                fontSize: 11,
                                fontWeight: 700,
                                padding: '2px 8px',
                                borderRadius: 999,
                                background: '#dcfce7',
                                color: '#166534'
                              }}
                            >
                              ✓ Signed PDF Ready
                            </span>
                          )}
                        </div>

                        {draft?.id ? (
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              flexWrap: 'wrap',
                              gap: 8,
                              padding: '8px 12px',
                              borderRadius: 8,
                              background: '#f0fdf4',
                              border: '1px solid #bbf7d0'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <FileText size={16} color="#15803d" />
                              <strong style={{ fontSize: 13, color: '#166534' }}>
                                {draft.originalName}
                              </strong>
                            </div>
                            <div className="mini-actions" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              <a
                                className="mini-btn"
                                href={fileUrl(draft.id, true)}
                                target="_blank"
                                rel="noreferrer"
                                style={{ display: 'inline-flex', alignItems: 'center', gap: 4, textDecoration: 'none' }}
                              >
                                <ExternalLink size={12} /> Preview
                              </a>
                              <label
                                className="mini-btn primary"
                                style={{ display: 'inline-flex', alignItems: 'center', gap: 4, cursor: isUploading ? 'wait' : 'pointer' }}
                              >
                                <input
                                  type="file"
                                  accept=".pdf,application/pdf"
                                  disabled={isUploading}
                                  onChange={(e) => handleSignedOfferUpload(a.id, e)}
                                  style={{ display: 'none' }}
                                />
                                <UploadCloud size={12} /> {isUploading ? 'Uploading...' : 'Replace PDF'}
                              </label>
                              <button
                                type="button"
                                className="mini-btn danger"
                                disabled={busy || isUploading}
                                onClick={() => removeSignedDraft(a.id)}
                                style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                              >
                                <Trash2 size={12} /> Remove
                              </button>
                            </div>
                          </div>
                        ) : (
                          <label
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 8,
                              padding: '10px 14px',
                              borderRadius: 8,
                              background: isUploading ? '#f1f5f9' : '#f8fafc',
                              border: '1px solid #cbd5e1',
                              cursor: isUploading ? 'wait' : 'pointer',
                              color: '#0369a1',
                              fontWeight: 600,
                              fontSize: 13
                            }}
                          >
                            <input
                              type="file"
                              accept=".pdf,application/pdf"
                              disabled={isUploading}
                              onChange={(e) => handleSignedOfferUpload(a.id, e)}
                              style={{ display: 'none' }}
                            />
                            <UploadCloud size={16} />
                            <span>
                              {isUploading
                                ? 'Uploading signed offer letter PDF...'
                                : 'Choose Signed Offer Letter (PDF only, max 10 MB)'}
                            </span>
                          </label>
                        )}

                        {uploadErr && (
                          <div style={{ color: '#b91c1c', fontSize: 12.5, fontWeight: 600 }}>
                            {uploadErr}
                          </div>
                        )}
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: 10
                        }}
                      >
                        <input
                          type="text"
                          placeholder="Optional response note for recruiter..."
                          value={responseNotes[a.id] || ''}
                          onChange={(e) =>
                            setResponseNotes((prev) => ({ ...prev, [a.id]: e.target.value }))
                          }
                          style={{
                            flex: '1 1 240px',
                            padding: '8px 12px',
                            borderRadius: 8,
                            border: '1px solid #cbd5e1',
                            fontSize: 13
                          }}
                        />
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <Button
                            variant="danger"
                            disabled={busy || isUploading}
                            onClick={() => respondOffer(a, 'DECLINED')}
                          >
                            Decline Offer
                          </Button>
                          <Button
                            disabled={busy || isUploading || !draft?.id}
                            title={!draft?.id ? 'Upload signed Offer Letter PDF first' : 'Submit signed offer & accept'}
                            onClick={() => respondOffer(a, 'ACCEPTED')}
                          >
                            <CheckCircle2 size={16} /> Accept Offer
                          </Button>
                        </div>
                      </div>
                      {!draft?.id && (
                        <small style={{ color: '#0369a1', fontWeight: 600 }}>
                          ℹ️ Upload your signed Offer Letter PDF above to enable the Accept Offer button.
                        </small>
                      )}
                    </div>
                  )}

                  {offerStatus === 'ACCEPTED' && a.signedOfferLetterFileId && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 10,
                        padding: '10px 14px',
                        borderRadius: 10,
                        background: '#ffffff',
                        border: '1px solid #86efac'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <CheckCircle2 size={18} color="#16a34a" />
                        <div>
                          <strong style={{ fontSize: 13.5, color: '#166534', display: 'block' }}>
                            Signed Offer Letter: {a.signedOfferLetterName || 'Signed Offer Letter.pdf'}
                          </strong>
                          {a.signedOfferUploadedAt && (
                            <small className="muted">
                              Submitted on <DateFmt value={a.signedOfferUploadedAt} />
                            </small>
                          )}
                        </div>
                      </div>
                      <div className="mini-actions" style={{ display: 'flex', gap: 8 }}>
                        <a
                          className="mini-btn"
                          href={fileUrl(a.signedOfferLetterFileId, true)}
                          target="_blank"
                          rel="noreferrer"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, textDecoration: 'none' }}
                        >
                          <ExternalLink size={13} /> Preview Signed PDF
                        </a>
                        <a
                          className="mini-btn primary"
                          href={fileUrl(a.signedOfferLetterFileId)}
                          download
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, textDecoration: 'none' }}
                        >
                          <Download size={13} /> Download Signed PDF
                        </a>
                      </div>
                    </div>
                  )}

                  {offerStatus !== 'PENDING' && a.offerRespondedAt && (
                    <small className="muted" style={{ fontWeight: 600 }}>
                      Responded on <DateFmt value={a.offerRespondedAt} />
                      {a.offerResponseNote ? ` — "${a.offerResponseNote}"` : ''}
                    </small>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {loading ? (
        <Loading />
      ) : (
        <Card title="All Submitted Applications">
          <DataTable
            rows={data.map((a) => ({
              ...a,
              company: a.job.company.name,
              title: a.job.title,
              appliedAt: a.createdAt
            }))}
            columns={[
              { key: 'company', label: 'Company' },
              {
                key: 'title',
                label: 'Job Title',
                render: (r) => {
                  const isExpired = r.job?.deadline ? new Date(r.job.deadline).getTime() < Date.now() : false;
                  return (
                    <div>
                      <div style={{ fontWeight: 600 }}>{r.title}</div>
                      {isExpired && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: 10.5,
                            fontWeight: 700,
                            background: '#fef2f2',
                            color: '#b91c1c',
                            border: '1px solid #fecaca',
                            padding: '1px 6px',
                            borderRadius: 999,
                            marginTop: 3
                          }}
                        >
                          <AlertCircle size={10} /> Deadline Passed / Closed
                        </span>
                      )}
                    </div>
                  );
                }
              },
              { key: 'appliedAt', label: 'Applied', render: (r) => <DateFmt value={r.appliedAt} /> },
              {
                key: 'status',
                label: 'Status & Offer',
                render: (r) => (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <Badge value={r.status} />
                    {r.status === 'SELECTED' && (
                      <Badge value={r.offerStatus || 'PENDING'} />
                    )}
                  </div>
                )
              },
              {
                key: 'id',
                label: 'View',
                render: (r) => (
                  <button className="mini-btn" onClick={() => setSelected(r)}>
                    {r.status === 'SELECTED' ? 'Timeline & Offer' : 'Timeline'}
                  </button>
                )
              }
            ]}
          />
        </Card>
      )}

      {selected && (
        <Modal
          title={`${selected.job.title} — Application Timeline`}
          onClose={() => setSelected(null)}
        >
          <p className="muted">{selected.job.company.name}</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
            <Badge value={selected.status} />
            {selected.status === 'SELECTED' && (
              <Badge value={selected.offerStatus || 'PENDING'} />
            )}
          </div>

          {selected.status === 'SELECTED' && selected.offerLetterFileId && (
            <div
              style={{
                padding: 12,
                borderRadius: 10,
                background: '#f8fafc',
                border: '1px solid #cbd5e1',
                marginBottom: 14,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                flexWrap: 'wrap'
              }}
            >
              <strong style={{ fontSize: 13 }}>{selected.offerLetterName || 'Offer Letter'}</strong>
              <div style={{ display: 'flex', gap: 6 }}>
                <a
                  className="mini-btn"
                  href={fileUrl(selected.offerLetterFileId, true)}
                  target="_blank"
                  rel="noreferrer"
                  style={{ textDecoration: 'none' }}
                >
                  Preview
                </a>
                <a
                  className="mini-btn primary"
                  href={fileUrl(selected.offerLetterFileId)}
                  download
                  style={{ textDecoration: 'none' }}
                >
                  Download
                </a>
              </div>
            </div>
          )}

          {selected.status === 'SELECTED' && selected.signedOfferLetterFileId && (
            <div
              style={{
                padding: 12,
                borderRadius: 10,
                background: '#f0fdf4',
                border: '1px solid #86efac',
                marginBottom: 14,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                flexWrap: 'wrap'
              }}
            >
              <strong style={{ fontSize: 13, color: '#166534' }}>
                Signed Offer: {selected.signedOfferLetterName || 'Signed Offer Letter.pdf'}
              </strong>
              <div style={{ display: 'flex', gap: 6 }}>
                <a
                  className="mini-btn"
                  href={fileUrl(selected.signedOfferLetterFileId, true)}
                  target="_blank"
                  rel="noreferrer"
                  style={{ textDecoration: 'none' }}
                >
                  Preview Signed
                </a>
                <a
                  className="mini-btn primary"
                  href={fileUrl(selected.signedOfferLetterFileId)}
                  download
                  style={{ textDecoration: 'none' }}
                >
                  Download Signed
                </a>
              </div>
            </div>
          )}

          <div className="timeline-list">
            {selected.history.map((h) => (
              <div className="timeline-row" key={h.id}>
                <strong>{h.toStatus}</strong>
                {h.note && <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>{h.note}</div>}
                <br />
                <DateFmt value={h.createdAt} />
              </div>
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}

// ============================================================================
// 8. PLACEMENT ANNOUNCEMENTS (PLACEMENT ADMIN & DEPARTMENT COORDINATOR)
// ============================================================================
/**
 * Announcements posted by Placement Administration or Department Coordinator.
 */
export function StudentAnnouncements() {
  const { data, loading, reload } = useLoad('/student/announcements');
  const { execute, message, error } = useAction();

  return (
    <>
      <PageHeading
        eyebrow="Placement updates"
        title="Placement Announcements"
        description="Official notices, circulars, and attachments from Placement Administration and your Department Coordinator."
      />

      <Notice message={message} />
      <Notice message={error} type="error" />

      {loading ? (
        <Loading />
      ) : (
        <div className="item-cards">
          {(data || []).map((a) => {
            const isAdmin = a.audience !== 'DEPARTMENT_STUDENTS';
            const isDeptSpecific =
              !isAdmin || (a.targetDepartments && a.targetDepartments.length > 0);
            return (
              <Card key={a.id}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                  <Badge value={isAdmin ? 'Placement Admin' : 'Department Coordinator'} />
                  <span
                    style={{
                      fontSize: 11.5,
                      padding: '3px 9px',
                      borderRadius: 999,
                      background: isDeptSpecific ? '#eef2f6' : '#eef9fb',
                      color: isDeptSpecific ? '#334155' : '#0d5f6d',
                      fontWeight: 600
                    }}
                  >
                    {isDeptSpecific ? 'Department Specific' : 'All Departments'}
                  </span>
                </div>
                <h3>{a.title}</h3>
                <p style={{ fontSize: 13.5, lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>
                  {a.body}
                </p>
                <AnnouncementAttachment announcement={a} />
                <div
                  style={{
                    marginTop: 14,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 10
                  }}
                >
                  <small className="muted">
                    Posted <DateFmt value={a.createdAt} />
                  </small>
                  {a.reads?.length ? (
                    <Badge value="Read" />
                  ) : (
                    <Button
                      variant="outline"
                      onClick={async () => {
                        await execute(() => api.post(`/common/announcements/${a.id}/read`));
                        reload();
                      }}
                    >
                      Mark as Read
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
          {!(data || []).length && <Empty title="No announcements yet" />}
        </div>
      )}
    </>
  );
}

// ============================================================================
// 9. OTHER JOB OPPORTUNITIES (ADMIN POSTED EXTERNAL / OFF-CAMPUS ROLES)
// ============================================================================
export function StudentOtherOpportunities() {
  const { data, loading, error } = useLoad('/student/other-opportunities');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [selectedOpp, setSelectedOpp] = useState(null);

  const items = data || [];
  const types = [...new Set(items.map((o) => o.jobType || 'Off-Campus'))];

  const filtered = items.filter((o) => {
    if (typeFilter !== 'ALL' && (o.jobType || 'Off-Campus') !== typeFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [o.title, o.organization, o.location, o.salary, o.eligibility, o.description, o.jobType]
      .filter(Boolean)
      .some((v) => v.toLowerCase().includes(q));
  });

  if (loading) return <Loading />;
  if (error) return <Notice type="error" message={error} />;

  return (
    <>
      <PageHeading
        eyebrow="External & Off-Campus Careers"
        title="Other Job Opportunities"
        description="Explore verified off-campus drives, walk-ins, internships, and external job openings shared by the University Placement Cell."
      />

      <StatGrid
        items={[
          {
            value: items.length,
            label: 'Active Opportunities',
            icon: 'globe',
            note: 'Open external & off-campus postings'
          },
          {
            value: items.filter((o) => o.attachmentFileId).length,
            label: 'With Flyers / PDFs',
            icon: 'resume',
            note: 'Circulars & brochures available'
          }
        ]}
      />

      <div className="filter-panel" style={{ marginTop: 20 }}>
        {types.length > 1 && (
          <div className="filter-pill-row">
            <button
              className={`filter-pill ${typeFilter === 'ALL' ? 'active' : ''}`}
              onClick={() => setTypeFilter('ALL')}
            >
              <span>All Types</span>
              <span className="pill-count">{items.length}</span>
            </button>
            {types.map((t) => (
              <button
                key={t}
                className={`filter-pill ${typeFilter === t ? 'active' : ''}`}
                onClick={() => setTypeFilter(t)}
              >
                <span>{t}</span>
                <span className="pill-count">
                  {items.filter((o) => (o.jobType || 'Off-Campus') === t).length}
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="filter-inputs-grid">
          <div className="filter-search-wrap">
            <Search size={15} className="search-icon" />
            <input
              type="text"
              placeholder="Search role, company, location, eligibility, package..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button className="filter-search-clear" onClick={() => setSearch('')}>
                <X size={14} />
              </button>
            )}
          </div>
          {(search || typeFilter !== 'ALL') && (
            <button
              className="filter-reset-action"
              onClick={() => {
                setSearch('');
                setTypeFilter('ALL');
              }}
            >
              <RotateCcw size={13} /> Reset
            </button>
          )}
        </div>

        <div className="filter-meta-bar">
          <span>
            Showing <strong>{filtered.length}</strong> of <strong>{items.length}</strong>{' '}
            opportunities
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <Empty
            title={
              items.length === 0
                ? 'No external job opportunities active right now'
                : 'No matching opportunities found'
            }
            text={
              items.length === 0
                ? 'Off-campus and external opportunities posted by the Placement Admin will appear here.'
                : 'Try adjusting your search or type filter.'
            }
          />
        </Card>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
            gap: 18
          }}
        >
          {filtered.map((opp) => (
            <OtherOpportunityCard
              key={opp.id}
              opp={opp}
              onViewDetails={(item) => setSelectedOpp(item)}
            />
          ))}
        </div>
      )}

      <OtherOpportunityModal opp={selectedOpp} onClose={() => setSelectedOpp(null)} />
    </>
  );
}
