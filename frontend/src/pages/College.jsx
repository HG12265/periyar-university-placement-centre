import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  PlusCircle,
  Search,
  RotateCcw,
  X,
  Eye,
  Pencil,
  Trash2,
  MapPin,
  Mail,
  Phone,
  BriefcaseBusiness,
  GraduationCap
} from 'lucide-react';
import {
  BarChart,
  Bar,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { api, download } from '../context/Auth.jsx';
import {
  PageHeading,
  StatGrid,
  Card,
  DataTable,
  Empty,
  Modal,
  CrudForm,
  Button,
  useLoad,
  Loading,
  Notice,
  useAction,
  ExportButton
} from '../components/UI.jsx';

export const PLACEMENT_FIELDS = [
  { name: 'studentName', label: 'Student Name', required: true, placeholder: 'Full name of placed student' },
  { name: 'studentEmail', label: 'Student Mail ID', type: 'email', required: true, placeholder: 'student@example.com' },
  { name: 'studentPhone', label: 'Student Mobile Number', required: true, placeholder: '+91 9876543210' },
  { name: 'department', label: 'Department', required: true, placeholder: 'e.g. Computer Science / B.Sc CS / MBA' },
  { name: 'passingYear', label: 'Passing Year', type: 'number', min: 1980, required: true, placeholder: String(new Date().getFullYear()) },
  { name: 'companyName', label: 'Company Name', required: true, placeholder: 'e.g. Zoho Corporation' },
  { name: 'companyEmail', label: 'Company Mail ID', type: 'email', required: true, placeholder: 'hr@company.com' },
  { name: 'role', label: 'Position (Role)', required: true, placeholder: 'e.g. Software Engineer / Analyst' },
  { name: 'package', label: 'Package', required: true, placeholder: 'e.g. 5.5 LPA' },
  {
    name: 'workLocation',
    label: 'Company Address (Work Location)',
    wide: true,
    required: true,
    placeholder: 'Full company office address / city'
  }
];

/**
 * Reusable Detail Modal displaying all 10 placed student fields (plus College for Admin)
 */
export function PlacementDetailModal({ record, onClose, showCollege = false }) {
  if (!record) return null;

  const details = [
    ...(showCollege
      ? [
          ['Affiliated College', record.college?.name || '—'],
          ['College Login Mail', record.college?.user?.email || '—']
        ]
      : []),
    ['Student Name', record.studentName],
    ['Student Mail ID', record.studentEmail],
    ['Student Mobile Number', record.studentPhone],
    ['Department', record.department],
    ['Passing Year', String(record.passingYear)],
    ['Company Name', record.companyName],
    ['Company Mail ID', record.companyEmail],
    ['Position (Role)', record.role],
    ['Package', record.package],
    ['Company Address (Work Location)', record.workLocation]
  ];

  return (
    <Modal title="Placed Student Record Details" onClose={onClose} wide>
      <div style={{ display: 'grid', gap: 14 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            padding: '12px 16px',
            borderRadius: 12,
            background: '#f8fafc',
            border: '1px solid #e2e8f0'
          }}
        >
          <div>
            <div style={{ fontWeight: 700, fontSize: 17, color: '#0f172a' }}>
              {record.studentName}
            </div>
            <div style={{ fontSize: 13, color: '#475569', marginTop: 2 }}>
              {record.department} • Batch {record.passingYear}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontWeight: 700, color: '#0f766e', fontSize: 15 }}>
              {record.companyName}
            </div>
            <div style={{ fontSize: 13, color: '#334155' }}>
              {record.role} • <strong>{record.package}</strong>
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: 12
          }}
        >
          {details.map(([label, val]) => (
            <div
              key={label}
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                border: '1px solid #e2e8f0',
                background: '#ffffff'
              }}
            >
              <div
                style={{
                  fontSize: 11.5,
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  color: '#64748b',
                  fontWeight: 600,
                  marginBottom: 4
                }}
              >
                {label}
              </div>
              <div style={{ fontSize: 14, color: '#0f172a', fontWeight: 500, wordBreak: 'break-word' }}>
                {val || '—'}
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
}

/**
 * -----------------------------------------------------------------------------
 * 1. CollegeDashboard
 * -----------------------------------------------------------------------------
 */
export function CollegeDashboard() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useLoad('/college/dashboard');
  const [profileModal, setProfileModal] = useState(false);
  const [detailRow, setDetailRow] = useState(null);
  const { execute, message, setMessage, error: actionError } = useAction();

  if (loading) return <Loading />;
  if (error) return <Notice type="error" message={error} />;

  const college = data.college || {};
  const s = data.stats || {};
  const byDepartment = data.byDepartment || [];
  const byYear = data.byYear || [];
  const recent = data.recent || [];

  const statItems = [
    {
      value: s.totalPlacements ?? 0,
      label: 'Placed Students',
      icon: 'students',
      to: '/college/placements',
      note: 'Manage placed student directory →'
    },
    {
      value: s.uniqueCompanies ?? 0,
      label: 'Recruiting Companies',
      icon: 'companies',
      to: '/college/placements',
      note: 'Distinct corporate recruiters'
    },
    {
      value: s.uniqueDepartments ?? 0,
      label: 'Departments Covered',
      icon: 'departments',
      note: 'Departments with reported offers'
    },
    {
      value: s.latestYear || '—',
      label: 'Latest Passing Year',
      icon: 'reports',
      note: 'Most recent reported batch'
    }
  ];

  return (
    <>
      <PageHeading
        eyebrow="Affiliated College Portal"
        title={college.name || 'College Placement Dashboard'}
        description={`Account: ${college.user?.email || '—'}${college.code ? ` • Code: ${college.code}` : ''}${college.city ? ` • ${college.city}` : ''}`}
        action={
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Button variant="outline" onClick={() => setProfileModal(true)}>
              College Details
            </Button>
            <Button icon={PlusCircle} onClick={() => navigate('/college/placements')}>
              Manage Placed Students
            </Button>
          </div>
        }
      />

      <Notice message={message} />
      <Notice message={actionError} type="error" />

      <StatGrid items={statItems} />

      <div className="split-grid" style={{ marginTop: 20 }}>
        <Card title="Placements by Department">
          {byDepartment.length === 0 ? (
            <Empty title="No placements reported yet" text="Add your placed students under the Placed Students tab to generate analytics." />
          ) : (
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={byDepartment.slice(0, 10)} margin={{ top: 10, right: 16, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Placed Students" fill="#132b4b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card title="Placements by Passing Year">
          {byYear.length === 0 ? (
            <Empty title="No year-wise trend yet" text="Year-wise placement comparison appears once student offers are entered." />
          ) : (
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={byYear} margin={{ top: 10, right: 16, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Placed Students" fill="#0f766e" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      <Card
        title="Recently Recorded Placed Students"
        style={{ marginTop: 20 }}
      >
        {recent.length === 0 ? (
          <Empty
            icon={GraduationCap}
            title="No placed students recorded yet"
            text="Use Placed Students in the sidebar to record company, package, role, and student contact details."
          />
        ) : (
          <DataTable
            rows={recent}
            columns={[
              {
                key: 'studentName',
                label: 'Student',
                render: (r) => (
                  <div>
                    <div style={{ fontWeight: 600 }}>{r.studentName}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>{r.studentEmail}</div>
                  </div>
                )
              },
              {
                key: 'department',
                label: 'Dept & Year',
                render: (r) => `${r.department} (${r.passingYear})`
              },
              {
                key: 'companyName',
                label: 'Company & Role',
                render: (r) => (
                  <div>
                    <div style={{ fontWeight: 600 }}>{r.companyName}</div>
                    <div style={{ fontSize: 12, color: '#475569' }}>{r.role}</div>
                  </div>
                )
              },
              { key: 'package', label: 'Package' },
              { key: 'workLocation', label: 'Work Location' },
              {
                key: 'id',
                label: 'View',
                render: (r) => (
                  <button className="mini-btn primary" onClick={() => setDetailRow(r)}>
                    View Details
                  </button>
                )
              }
            ]}
          />
        )}
      </Card>

      {profileModal && (
        <Modal title="Update College Contact Details" onClose={() => setProfileModal(false)}>
          <CrudForm
            title={college.name || 'College Info'}
            fields={[
              { name: 'code', label: 'College Code', placeholder: 'Optional institutional code' },
              { name: 'city', label: 'City / District', placeholder: 'e.g. Salem, Namakkal, Dharmapuri' },
              { name: 'phone', label: 'College Placement Cell Phone', placeholder: 'Office phone number' }
            ]}
            initial={{
              code: college.code || '',
              city: college.city || '',
              phone: college.phone || ''
            }}
            onSave={(vals) => api.patch('/college/profile', vals)}
            onClose={(saved) => {
              setProfileModal(false);
              if (saved) {
                setMessage('College contact details updated');
                reload();
              }
            }}
          />
        </Modal>
      )}

      <PlacementDetailModal record={detailRow} onClose={() => setDetailRow(null)} />
    </>
  );
}

/**
 * -----------------------------------------------------------------------------
 * 2. CollegePlacements
 * -----------------------------------------------------------------------------
 * Full CRUD management for Affiliated College Placed Students.
 */
export function CollegePlacements() {
  const { data, loading, error, reload } = useLoad('/college/placements');
  const [modal, setModal] = useState(null);
  const [detailRow, setDetailRow] = useState(null);
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('ALL');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const { execute, message, setMessage, error: actionError } = useAction();

  const items = data?.items || [];
  const years = data?.years || [];
  const departments = data?.departments || [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((r) => {
      if (yearFilter !== 'ALL' && String(r.passingYear) !== yearFilter) return false;
      if (deptFilter !== 'ALL' && r.department !== deptFilter) return false;
      if (!q) return true;
      return [
        r.studentName,
        r.studentEmail,
        r.studentPhone,
        r.department,
        String(r.passingYear),
        r.companyName,
        r.companyEmail,
        r.role,
        r.package,
        r.workLocation
      ]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q));
    });
  }, [items, search, yearFilter, deptFilter]);

  const isFiltered = search.trim() !== '' || yearFilter !== 'ALL' || deptFilter !== 'ALL';

  function resetFilters() {
    setSearch('');
    setYearFilter('ALL');
    setDeptFilter('ALL');
  }

  const exportUrl = () => {
    const params = new URLSearchParams();
    if (yearFilter !== 'ALL') params.set('passingYear', yearFilter);
    if (deptFilter !== 'ALL') params.set('department', deptFilter);
    if (search.trim()) params.set('q', search.trim());
    const qs = params.toString();
    return `/college/placements/export${qs ? `?${qs}` : ''}`;
  };

  if (loading) return <Loading />;
  if (error) return <Notice type="error" message={error} />;

  const columns = [
    {
      key: 'studentName',
      label: 'Student',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600, color: '#0f172a' }}>{r.studentName}</div>
          <div style={{ fontSize: 12, color: '#475569' }}>
            <Mail size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            {r.studentEmail}
          </div>
          <div style={{ fontSize: 12, color: '#64748b' }}>
            <Phone size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            {r.studentPhone}
          </div>
        </div>
      )
    },
    {
      key: 'department',
      label: 'Department & Year',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.department}</div>
          <div style={{ fontSize: 12, color: '#64748b' }}>Passing Year: {r.passingYear}</div>
        </div>
      )
    },
    {
      key: 'companyName',
      label: 'Company & Mail ID',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600, color: '#0f172a' }}>{r.companyName}</div>
          <div style={{ fontSize: 12, color: '#475569' }}>{r.companyEmail}</div>
        </div>
      )
    },
    {
      key: 'role',
      label: 'Position & Package',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.role}</div>
          <div style={{ fontSize: 12, color: '#0f766e', fontWeight: 600 }}>{r.package}</div>
        </div>
      )
    },
    {
      key: 'workLocation',
      label: 'Company Address (Location)',
      render: (r) => (
        <div style={{ maxWidth: 220, fontSize: 13, color: '#334155' }}>
          <MapPin size={12} style={{ verticalAlign: 'middle', marginRight: 4, color: '#64748b' }} />
          {r.workLocation}
        </div>
      )
    },
    {
      key: 'id',
      label: 'Actions',
      render: (r) => (
        <div className="mini-actions">
          <button className="mini-btn" title="View all 10 fields" onClick={() => setDetailRow(r)}>
            <Eye size={13} /> View
          </button>
          <button className="mini-btn primary" onClick={() => setModal(r)}>
            <Pencil size={13} /> Edit
          </button>
          <button
            className="mini-btn danger"
            onClick={async () => {
              if (confirm(`Delete placed student record for "${r.studentName}"?`)) {
                const res = await execute(() => api.delete(`/college/placements/${r.id}`));
                if (res) reload();
              }
            }}
          >
            <Trash2 size={13} /> Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <>
      <PageHeading
        eyebrow="Placement Reporting"
        title="Placed Students List"
        description="Submit and manage your affiliated college's placed students for Periyar University monitoring."
        action={
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <ExportButton
              onClick={() => download(exportUrl(), 'college_placed_students.xlsx')}
            />
            <Button
              icon={PlusCircle}
              onClick={() => setModal({ passingYear: new Date().getFullYear() })}
            >
              Add Placed Student
            </Button>
          </div>
        }
      />

      <Notice message={message} />
      <Notice message={actionError} type="error" />

      <div className="filter-panel">
        <div className="filter-inputs-grid">
          <div className="filter-search-wrap">
            <Search size={15} className="search-icon" />
            <input
              type="text"
              placeholder="Search student, email, phone, company, role, location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button className="filter-search-clear" onClick={() => setSearch('')}>
                <X size={14} />
              </button>
            )}
          </div>

          <select
            className="filter-dropdown"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
          >
            <option value="ALL">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            className="filter-dropdown"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
          >
            <option value="ALL">All Passing Years</option>
            {years.map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>

          {isFiltered && (
            <button className="filter-reset-action" onClick={resetFilters}>
              <RotateCcw size={13} /> Reset
            </button>
          )}
        </div>

        <div className="filter-meta-bar">
          <span>
            Showing <strong>{filtered.length}</strong> of <strong>{items.length}</strong> placed student records
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <Empty
            icon={BriefcaseBusiness}
            title={items.length === 0 ? 'No placed students added yet' : 'No matching records'}
            text={
              items.length === 0
                ? 'Click "Add Placed Student" to enter company, role, package, and student contact details.'
                : 'Try adjusting your search or dropdown filters.'
            }
          />
        </Card>
      ) : (
        <Card>
          <DataTable rows={filtered} columns={columns} />
        </Card>
      )}

      {modal && (
        <Modal
          title={modal.id ? 'Edit Placed Student Record' : 'Add Placed Student Record'}
          wide
          onClose={() => setModal(null)}
        >
          <CrudForm
            title={
              modal.id
                ? `Updating record for ${modal.studentName}`
                : 'Enter Placed Student & Employer Details'
            }
            fields={PLACEMENT_FIELDS}
            initial={modal}
            submitLabel={modal.id ? 'Update Record' : 'Add Placed Student'}
            onSave={(vals) =>
              modal.id
                ? api.patch(`/college/placements/${modal.id}`, vals)
                : api.post('/college/placements', vals)
            }
            onClose={(saved) => {
              const wasEdit = Boolean(modal?.id);
              setModal(null);
              if (saved) {
                setMessage(wasEdit ? 'Placed student record updated' : 'Placed student record added');
                reload();
              }
            }}
          />
        </Modal>
      )}

      <PlacementDetailModal record={detailRow} onClose={() => setDetailRow(null)} />
    </>
  );
}
