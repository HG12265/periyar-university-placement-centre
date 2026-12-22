import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  PlusCircle,
  ChevronRight,
  Building2,
  GraduationCap,
  ChartNoAxesCombined,
  Users,
  Paperclip,
  Search,
  SlidersHorizontal,
  RotateCcw,
  X,
  Filter,
  Printer,
  AlertCircle,
  KeyRound,
  Eye,
  Mail,
  Phone,
  MapPin,
  Trash2,
  Calendar,
  UserCheck,
  ArrowLeft,
  CheckCircle2,
  Pencil,
  ExternalLink,
  BriefcaseBusiness,
  Award,
  Download
} from 'lucide-react';
import {
  BarChart,
  Bar,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';
import { api, download, errorText, fileUrl } from '../context/Auth.jsx';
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
  ExportButton,
  DateFmt,
  formatDateTime,
  toLocalDateTimeInput,
  driveTargetLabel,
  DriveStatusBadge,
  AnnouncementAttachment,
  AnnouncementAttachmentPicker,
  StudentResumeModal,
  downloadResumePdf,
  JobAttachment,
  JobAttachmentPicker,
  CompanyProfileModal
} from '../components/UI.jsx';

const yesNo = [
  { label: 'Active', value: 'ACTIVE' },
  { label: 'Disabled', value: 'DISABLED' }
];

/**
 * -----------------------------------------------------------------------------
 * 1. AdminDashboard
 * -----------------------------------------------------------------------------
 * Executive placement overview with department-wise and monthly charts.
 */
export function AdminDashboard() {
  const { data, loading, error } = useLoad('/admin/dashboard');
  const [analyticsTab, setAnalyticsTab] = useState('DEPARTMENT');

  if (loading) return <Loading />;
  if (error) return <Notice type="error" message={error} />;

  const s = data.stats;
  const byDepartment = data.byDepartment || [];
  const byProgramme = data.byProgramme || [];
  const byYear = data.byYear || [];

  const statItems = [
    {
      value: s.students,
      label: 'Total Students',
      icon: 'students',
      to: '/admin/students',
      note: 'View student directory →'
    },
    {
      value: s.companies,
      label: 'Registered Companies',
      icon: 'companies',
      to: '/admin/companies',
      note: 'Manage recruiter accounts →'
    },
    {
      value: s.jobs,
      label: 'Jobs Posted',
      icon: 'jobs',
      to: '/admin/job-approvals?tab=ALL',
      note: 'View all postings →'
    },
    {
      value: s.approved,
      label: 'Approved Jobs',
      icon: 'approvals',
      to: '/admin/job-approvals?tab=APPROVED',
      note: 'Active campus drives →'
    },
    {
      value: s.pending,
      label: 'Pending Approvals',
      icon: 'approvals',
      to: '/admin/job-approvals?tab=PENDING',
      note: s.pending > 0 ? '⚠️ Review pending drives →' : 'All drives reviewed →'
    },
    {
      value: s.placed,
      label: 'Placed Students',
      icon: 'students',
      to: '/admin/reports?tab=WITH_PLACED',
      note: 'View placed departments →'
    },
    {
      value: s.offers,
      label: 'Selected Offers',
      icon: 'reports',
      to: '/admin/reports',
      note: `${s.acceptedOffers ?? 0} offers accepted · Detailed reports →`
    },
    {
      value: s.applications,
      label: 'Applications',
      icon: 'applications',
      to: '/admin/students?tab=APPLIED',
      note: 'View applicant students →'
    }
  ];

  return (
    <>
      <PageHeading
        eyebrow="Placement administration"
        title="Placement Cell Overview"
        description="A real-time view of campus recruitment, students and selected offers."
      />

      <div className="role-welcome">
        <div>
          <span className="eyebrow" style={{ color: '#abdadb' }}>
            MANAGE THE PLACEMENT ECOSYSTEM
          </span>
          <h2>Great outcomes begin with clear oversight.</h2>
          <p>
            Review recruitment activity, manage university departments and
            monitor placement results.
          </p>
        </div>
        <ChartNoAxesCombined size={80} />
      </div>

      <StatGrid items={statItems} />

      <div className="chart-grid">
        <Card
          title="Placement Analytics (Dept / Programme / Year)"
          action={
            <div className="mini-actions" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[
                { id: 'DEPARTMENT', label: 'Department-Wise' },
                { id: 'PROGRAMME', label: 'Programme-Wise' },
                { id: 'YEAR', label: 'Year-Wise' }
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`mini-btn ${analyticsTab === t.id ? 'primary' : ''}`}
                  onClick={() => setAnalyticsTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          }
        >
          <div className="dashboard-chart">
            {analyticsTab === 'DEPARTMENT' && (
              <ResponsiveContainer width="100%" height={270}>
                <BarChart
                  data={byDepartment}
                  margin={{ top: 10, right: 15, bottom: 30, left: 0 }}
                >
                  <CartesianGrid vertical={false} stroke="#edf0f5" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10 }}
                    angle={-22}
                    textAnchor="end"
                    height={62}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="students" name="Total Students" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="placed" name="Placed Students" fill="#167d8d" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="acceptedOffers" name="Accepted Offers" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
            {analyticsTab === 'PROGRAMME' && (
              <ResponsiveContainer width="100%" height={270}>
                <BarChart
                  data={byProgramme.slice(0, 12)}
                  margin={{ top: 10, right: 15, bottom: 36, left: 0 }}
                >
                  <CartesianGrid vertical={false} stroke="#edf0f5" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 9.5 }}
                    angle={-24}
                    textAnchor="end"
                    height={70}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="students" name="Total Students" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="placed" name="Placed Students" fill="#0284c7" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="acceptedOffers" name="Accepted Offers" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
            {analyticsTab === 'YEAR' && (
              byYear.length > 0 ? (
                <ResponsiveContainer width="100%" height={270}>
                  <BarChart
                    data={byYear}
                    margin={{ top: 10, right: 15, bottom: 10, left: 0 }}
                  >
                    <CartesianGrid vertical={false} stroke="#edf0f5" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="students" name="Total Students" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="placed" name="Placed Students" fill="#167d8d" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="acceptedOffers" name="Accepted Offers" fill="#eab64f" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <Empty title="No student batch data available yet" />
              )
            )}
          </div>
        </Card>

        <Card title="Monthly Selected Offers">
          <ResponsiveContainer width="100%" height={270}>
            <BarChart data={data.monthly}>
              <CartesianGrid vertical={false} stroke="#edf0f5" />
              <XAxis dataKey="month" tick={{ fontSize: 10 }} />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="count" fill="#eab64f" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          {!data.monthly.length && (
            <Empty title="No confirmed selections yet" />
          )}
        </Card>
      </div>
    </>
  );
}

/**
 * -----------------------------------------------------------------------------
 * 2. Departments
 * -----------------------------------------------------------------------------
 * Department and academic programme configuration management.
 */
export function Departments() {
  const { data, loading, reload } = useLoad('/admin/departments');
  const [modal, setModal] = useState(null);
  const { execute, message, error } = useAction();

  // Filters State
  const [search, setSearch] = useState('');
  const [deptTab, setDeptTab] = useState('ALL');
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('name');

  const close = (ok) => {
    setModal(null);
    if (ok) reload();
  };

  const departmentFields = [
    { name: 'name', label: 'Department Name', required: true },
    { name: 'code', label: 'Department Code' }
  ];

  const programmeFields = [
    { name: 'name', label: 'Programme Name', required: true },
    { name: 'code', label: 'Programme Code' },
    {
      name: 'level',
      label: 'Level',
      type: 'select',
      required: true,
      options: ['UG', 'PG']
    }
  ];

  const deptList = data || [];

  const tabCounts = {
    ALL: deptList.length,
    ACTIVE: deptList.filter((d) => d.active).length,
    DISABLED: deptList.filter((d) => !d.active).length,
    HAS_PG: deptList.filter((d) => (d.programmes || []).some((p) => p.level === 'PG')).length,
    HAS_UG: deptList.filter((d) => (d.programmes || []).some((p) => p.level === 'UG')).length,
    HAS_STUDENTS: deptList.filter((d) => (d._count?.students || 0) > 0).length
  };

  const isFiltered =
    search.trim() !== '' ||
    deptTab !== 'ALL' ||
    levelFilter !== 'ALL' ||
    sortBy !== 'name';

  function resetFilters() {
    setSearch('');
    setDeptTab('ALL');
    setLevelFilter('ALL');
    setSortBy('name');
  }

  const filteredDepts = deptList
    .filter((d) => {
      if (deptTab === 'ACTIVE' && !d.active) return false;
      if (deptTab === 'DISABLED' && d.active) return false;
      if (deptTab === 'HAS_PG' && !(d.programmes || []).some((p) => p.level === 'PG')) return false;
      if (deptTab === 'HAS_UG' && !(d.programmes || []).some((p) => p.level === 'UG')) return false;
      if (deptTab === 'HAS_STUDENTS' && (d._count?.students || 0) === 0) return false;

      if (levelFilter === 'PG' && !(d.programmes || []).some((p) => p.level === 'PG')) return false;
      if (levelFilter === 'UG' && !(d.programmes || []).some((p) => p.level === 'UG')) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const matchName = d.name?.toLowerCase().includes(q);
        const matchCode = d.code?.toLowerCase().includes(q);
        const matchProg = (d.programmes || []).some(
          (p) => p.name?.toLowerCase().includes(q) || p.code?.toLowerCase().includes(q)
        );
        if (!matchName && !matchCode && !matchProg) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'students_desc') return (b._count?.students || 0) - (a._count?.students || 0);
      if (sortBy === 'programmes_desc') return (b.programmes?.length || 0) - (a.programmes?.length || 0);
      if (sortBy === 'code') return (a.code || '').localeCompare(b.code || '');
      return 0;
    });

  return (
    <>
      <PageHeading
        title="Departments & Programmes"
        eyebrow="University structure"
        description="Create departments and their academic programmes. Linked records are preserved."
        action={
          <Button icon={PlusCircle} onClick={() => setModal({ type: 'department' })}>
            Add Department
          </Button>
        }
      />

      <Notice message={message} />
      <Notice message={error} type="error" />

      {/* Advanced Filter Toolbar */}
      <div className="filter-panel">
        <div className="filter-pill-row">
          {[
            { id: 'ALL', label: 'All Departments' },
            { id: 'ACTIVE', label: 'Active Only' },
            { id: 'HAS_PG', label: 'Has PG Programmes' },
            { id: 'HAS_UG', label: 'Has UG Programmes' },
            { id: 'HAS_STUDENTS', label: 'Enrolled Students' },
            { id: 'DISABLED', label: 'Disabled' }
          ].map((tab) => (
            <button
              key={tab.id}
              className={`filter-pill ${deptTab === tab.id ? 'active' : ''}`}
              onClick={() => setDeptTab(tab.id)}
            >
              <span>{tab.label}</span>
              <span className="pill-count">{tabCounts[tab.id] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="filter-inputs-grid">
          <div className="filter-search-wrap">
            <Search size={15} className="search-icon" />
            <input
              type="text"
              placeholder="Search by department name, code, or programme..."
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
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
          >
            <option value="ALL">All Programme Levels</option>
            <option value="PG">Contains PG Programmes</option>
            <option value="UG">Contains UG Programmes</option>
          </select>

          <select
            className="filter-dropdown"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="name">Sort: Department Name (A–Z)</option>
            <option value="students_desc">Sort: Most Students</option>
            <option value="programmes_desc">Sort: Most Programmes</option>
            <option value="code">Sort: Department Code</option>
          </select>

          {isFiltered && (
            <button className="filter-reset-action" onClick={resetFilters}>
              <RotateCcw size={13} /> Reset Filters
            </button>
          )}
        </div>

        <div className="filter-meta-bar">
          <span>
            Showing <strong>{filteredDepts.length}</strong> of <strong>{deptList.length}</strong> academic departments
            {isFiltered && ' (filtered)'}
          </span>
          {isFiltered && <span style={{ color: '#0e7043' }}>✓ Filters Active</span>}
        </div>
      </div>

      {loading ? (
        <Loading />
      ) : filteredDepts.length === 0 ? (
        <Card>
          <div className="filter-empty-state">
            <SlidersHorizontal size={34} style={{ color: '#94a3b8' }} />
            <strong>No matching departments found</strong>
            <span>No academic departments match your search or filter settings.</span>
            {isFiltered && (
              <div style={{ marginTop: 8 }}>
                <Button variant="outline" icon={RotateCcw} onClick={resetFilters}>
                  Clear All Filters
                </Button>
              </div>
            )}
          </div>
        </Card>
      ) : (
        <div className="item-cards">
          {filteredDepts.map((d) => (
            <Card key={d.id} className="department-card">
              <div className="portal-icon p-teal" style={{ marginBottom: 14 }}>
                <GraduationCap size={24} />
              </div>
              <h3>
                {d.name} <Badge value={d.active ? 'Active' : 'Disabled'} />
              </h3>
              <p>
                {d.code || 'No department code'} · {d._count.students} students
              </p>

              <div className="list-rows">
                {d.programmes.map((p) => (
                  <div className="list-row" key={p.id}>
                    <div>
                      <strong>{p.name}</strong>
                      <small>
                        {p.level} · {p.active ? 'Active' : 'Archived'}
                      </small>
                    </div>
                    <div className="mini-actions">
                      <button
                        className="mini-btn"
                        onClick={() =>
                          setModal({ type: 'programme', programme: p, dept: d })
                        }
                      >
                        Edit
                      </button>
                      <button
                        className="mini-btn danger"
                        onClick={async () => {
                          if (
                            confirm(
                              `Permanently delete programme "${p.name}"? This action cannot be undone.`
                            )
                          ) {
                            const res = await execute(() =>
                              api.delete(`/admin/programmes/${p.id}`)
                            );
                            if (res) reload();
                          }
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mini-actions" style={{ marginTop: 15 }}>
                <Button
                  variant="outline"
                  icon={PlusCircle}
                  onClick={() => setModal({ type: 'programme', dept: d })}
                >
                  Add Programme
                </Button>
                <button
                  className="mini-btn"
                  onClick={() =>
                    setModal({ type: 'department', department: d })
                  }
                >
                  Edit
                </button>
                <button
                  className="mini-btn danger"
                  onClick={async () => {
                    if (
                      confirm(
                        `Permanently delete department "${d.name}" and all its programmes and coordinators? This action cannot be undone.`
                      )
                    ) {
                      const res = await execute(() =>
                        api.delete(`/admin/departments/${d.id}`)
                      );
                      if (res) reload();
                    }
                  }}
                >
                  Delete
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {modal && (
        <Modal
          title={
            modal.type === 'department'
              ? 'Department Details'
              : 'Programme Details'
          }
          onClose={() => close(false)}
        >
          <CrudForm
            fields={
              modal.type === 'department' ? departmentFields : programmeFields
            }
            title={
              modal.type === 'department'
                ? 'Department information'
                : `Programme in ${modal.dept.name}`
            }
            initial={modal.department || modal.programme || { level: 'PG' }}
            onClose={close}
            onSave={(v) =>
              modal.type === 'department'
                ? modal.department
                  ? api.patch(`/admin/departments/${modal.department.id}`, v)
                  : api.post('/admin/departments', v)
                : modal.programme
                  ? api.patch(`/admin/programmes/${modal.programme.id}`, v)
                  : api.post(`/admin/departments/${modal.dept.id}/programmes`, v)
            }
          />
          {(modal.department || modal.programme) && (
            <div style={{ display: 'flex', gap: 10, marginTop: 15, flexWrap: 'wrap' }}>
              <Button
                variant="outline"
                onClick={async () => {
                  if (
                    confirm(
                      'Archive this record? Existing student placement data will remain.'
                    )
                  ) {
                    await execute(() =>
                      modal.type === 'department'
                        ? api.patch(
                          `/admin/departments/${modal.department.id}`,
                          { ...modal.department, active: false }
                        )
                        : api.patch(
                          `/admin/programmes/${modal.programme.id}`,
                          { ...modal.programme, active: false }
                        )
                    );
                    close(true);
                  }
                }}
              >
                Archive / Deactivate
              </Button>
              <Button
                variant="danger"
                onClick={async () => {
                  const isDept = modal.type === 'department';
                  const name = isDept ? modal.department.name : modal.programme.name;
                  if (
                    confirm(
                      `Permanently delete ${isDept ? 'department' : 'programme'} "${name}"? This action cannot be undone.`
                    )
                  ) {
                    const res = await execute(() =>
                      isDept
                        ? api.delete(`/admin/departments/${modal.department.id}`)
                        : api.delete(`/admin/programmes/${modal.programme.id}`)
                    );
                    if (res) close(true);
                  }
                }}
              >
                Permanent Delete
              </Button>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}

/**
 * -----------------------------------------------------------------------------
 * 3. Companies
 * -----------------------------------------------------------------------------
 * Managing corporate recruiter partner accounts.
 */
export function Companies() {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'ALL';
  const { data, loading, reload } = useLoad('/admin/companies');
  const [modal, setModal] = useState(null);
  const [resetModal, setResetModal] = useState(null);
  const [profileCompany, setProfileCompany] = useState(null);
  const { execute, message, setMessage, error } = useAction();

  // Filters State
  const [search, setSearch] = useState('');
  const [statusTab, setStatusTab] = useState(initialTab);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [jobsFilter, setJobsFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('name');

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam) setStatusTab(tabParam);
  }, [searchParams]);

  const fields = [
    { name: 'name', label: 'Company Name', required: true },
    { name: 'email', label: 'Login Email', type: 'email', required: true },
    {
      name: 'password',
      label: 'Initial Strong Password',
      type: 'password',
      required: true
    }
  ];

  const editFields = [
    { name: 'name', label: 'Company Name', required: true },
    { name: 'status', label: 'Account Status', type: 'select', options: yesNo }
  ];

  const companiesList = data || [];

  const tabCounts = {
    ALL: companiesList.length,
    ACTIVE: companiesList.filter((c) => c.user?.status === 'ACTIVE').length,
    DISABLED: companiesList.filter((c) => c.user?.status === 'DISABLED').length,
    WITH_JOBS: companiesList.filter((c) => (c._count?.jobs || 0) > 0).length,
    ZERO_JOBS: companiesList.filter((c) => (c._count?.jobs || 0) === 0).length
  };

  const isFiltered =
    search.trim() !== '' ||
    statusTab !== 'ALL' ||
    statusFilter !== 'ALL' ||
    jobsFilter !== 'ALL' ||
    sortBy !== 'name';

  function resetFilters() {
    setSearch('');
    setStatusTab('ALL');
    setStatusFilter('ALL');
    setJobsFilter('ALL');
    setSortBy('name');
  }

  const filteredCompanies = companiesList
    .filter((c) => {
      const status = c.user?.status || 'ACTIVE';
      const jobsCount = c._count?.jobs || 0;

      if (statusTab === 'ACTIVE' && status !== 'ACTIVE') return false;
      if (statusTab === 'DISABLED' && status !== 'DISABLED') return false;
      if (statusTab === 'WITH_JOBS' && jobsCount === 0) return false;
      if (statusTab === 'ZERO_JOBS' && jobsCount > 0) return false;

      if (statusFilter !== 'ALL' && status !== statusFilter) return false;
      if (jobsFilter === 'WITH_JOBS' && jobsCount === 0) return false;
      if (jobsFilter === 'ZERO_JOBS' && jobsCount > 0) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const matchName = c.name?.toLowerCase().includes(q);
        const matchEmail = c.user?.email?.toLowerCase().includes(q);
        if (!matchName && !matchEmail) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'jobs_desc') return (b._count?.jobs || 0) - (a._count?.jobs || 0);
      if (sortBy === 'newest') return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      return 0;
    });

  const columns = [
    { key: 'name', label: 'Company' },
    { key: 'email', label: 'Account Email' },
    { key: 'jobs', label: 'Jobs' },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <Badge value={r.status} />
    },
    {
      key: 'id',
      label: 'Actions',
      render: (r) => (
        <div className="mini-actions">
          <button className="mini-btn" onClick={() => setProfileCompany(r)}>
            View Profile
          </button>
          <button className="mini-btn" onClick={() => setModal(r)}>
            Manage
          </button>
          <button
            className="mini-btn"
            title="Reset recruiter password"
            onClick={() => setResetModal(r)}
          >
            <KeyRound size={13} /> Reset Password
          </button>
          <button
            className="mini-btn danger"
            onClick={async () => {
              if (
                confirm(
                  `Are you sure you want to permanently delete company "${r.name}"? All its job postings, recruiter login, and applicant records will be permanently removed.`
                )
              ) {
                const res = await execute(() =>
                  api.delete(`/admin/companies/${r.id}`)
                );
                if (res) reload();
              }
            }}
          >
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <>
      <PageHeading
        eyebrow="Recruitment partners"
        title="Company Management"
        description="Only placement administrators can create recruiter accounts."
        action={
          <Button icon={PlusCircle} onClick={() => setModal({})}>
            Add Company
          </Button>
        }
      />

      <Notice message={message} />
      <Notice message={error} type="error" />

      {/* Advanced Filter Toolbar */}
      <div className="filter-panel">
        <div className="filter-pill-row">
          {[
            { id: 'ALL', label: 'All Companies' },
            { id: 'ACTIVE', label: 'Active Accounts' },
            { id: 'WITH_JOBS', label: 'Has Posted Jobs' },
            { id: 'ZERO_JOBS', label: 'Zero Jobs Posted' },
            { id: 'DISABLED', label: 'Disabled / Inactive' }
          ].map((tab) => (
            <button
              key={tab.id}
              className={`filter-pill ${statusTab === tab.id ? 'active' : ''}`}
              onClick={() => setStatusTab(tab.id)}
            >
              <span>{tab.label}</span>
              <span className="pill-count">{tabCounts[tab.id] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="filter-inputs-grid">
          <div className="filter-search-wrap">
            <Search size={15} className="search-icon" />
            <input
              type="text"
              placeholder="Search by company name, account email..."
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
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Account Statuses</option>
            <option value="ACTIVE">Active Only</option>
            <option value="DISABLED">Disabled Only</option>
          </select>

          <select
            className="filter-dropdown"
            value={jobsFilter}
            onChange={(e) => setJobsFilter(e.target.value)}
          >
            <option value="ALL">All Job Volumes</option>
            <option value="WITH_JOBS">Has Posted Jobs (≥ 1)</option>
            <option value="ZERO_JOBS">No Jobs Posted (0)</option>
          </select>

          <select
            className="filter-dropdown"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="name">Sort: Company Name (A–Z)</option>
            <option value="jobs_desc">Sort: Most Jobs Posted</option>
            <option value="newest">Sort: Newest Registered</option>
          </select>

          {isFiltered && (
            <button className="filter-reset-action" onClick={resetFilters}>
              <RotateCcw size={13} /> Reset Filters
            </button>
          )}
        </div>

        <div className="filter-meta-bar">
          <span>
            Showing <strong>{filteredCompanies.length}</strong> of <strong>{companiesList.length}</strong> companies
            {isFiltered && ' (filtered)'}
          </span>
          {isFiltered && <span style={{ color: '#0e7043' }}>✓ Filters Active</span>}
        </div>
      </div>

      {loading ? (
        <Loading />
      ) : filteredCompanies.length === 0 ? (
        <Card>
          <div className="filter-empty-state">
            <SlidersHorizontal size={34} style={{ color: '#94a3b8' }} />
            <strong>No matching companies found</strong>
            <span>No recruiter partner accounts match your current search and filter combination.</span>
            {isFiltered && (
              <div style={{ marginTop: 8 }}>
                <Button variant="outline" icon={RotateCcw} onClick={resetFilters}>
                  Clear All Filters
                </Button>
              </div>
            )}
          </div>
        </Card>
      ) : (
        <Card>
          <DataTable
            rows={filteredCompanies.map((c) => ({
              ...c,
              email: c.user?.email || '—',
              status: c.user?.status || 'ACTIVE',
              jobs: c._count?.jobs ?? 0
            }))}
            columns={columns}
          />
        </Card>
      )}

      {modal && (
        <Modal
          title={modal.id ? 'Edit Company' : 'Add Recruiter Company'}
          onClose={() => setModal(null)}
        >
          <CrudForm
            fields={modal.id ? editFields : fields}
            initial={
              modal.id ? { name: modal.name, status: modal.user?.status || modal.status } : {}
            }
            onSave={(v) =>
              modal.id
                ? api.patch(`/admin/companies/${modal.id}`, v)
                : api.post('/admin/companies', v)
            }
            onClose={(ok) => {
              setModal(null);
              if (ok) reload();
            }}
            submitLabel={
              modal.id ? 'Update Company' : 'Create Company Account'
            }
          />
          {!modal.id && (
            <p className="muted" style={{ fontSize: 12 }}>
              The recruiter must change the initial password at first sign-in.
            </p>
          )}
          {modal.id && (
            <div style={{ marginTop: 20, paddingTop: 15, borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                variant="danger"
                onClick={async () => {
                  if (
                    confirm(
                      `Are you sure you want to permanently delete company "${modal.name}"? All its job postings and recruiter account will be removed.`
                    )
                  ) {
                    const res = await execute(() =>
                      api.delete(`/admin/companies/${modal.id}`)
                    );
                    setModal(null);
                    if (res) reload();
                  }
                }}
              >
                Permanent Delete Company
              </Button>
            </div>
          )}
        </Modal>
      )}
      {profileCompany && (
        <CompanyProfileModal
          company={profileCompany}
          onClose={() => setProfileCompany(null)}
        />
      )}
      {resetModal && (
        <Modal title="Reset Company Password" onClose={() => setResetModal(null)}>
          <CrudForm
            title={`Set temporary initial password for ${resetModal.name}`}
            fields={[
              {
                name: 'password',
                label: 'New Initial Password',
                type: 'password',
                required: true,
                placeholder: 'Minimum 6 characters'
              }
            ]}
            initial={{ password: '' }}
            submitLabel="Reset Password"
            onSave={(vals) =>
              api.post(`/admin/companies/${resetModal.id}/reset-password`, vals)
            }
            onClose={(saved) => {
              const companyName = resetModal?.name || 'company';
              setResetModal(null);
              if (saved) {
                setMessage(`Password reset for "${companyName}". Recruiter must change it on next login.`);
                reload();
              }
            }}
          />
        </Modal>
      )}
    </>
  );
}

/**
 * -----------------------------------------------------------------------------
 * 4. Coordinators
 * -----------------------------------------------------------------------------
 * Placement coordinator assignments for each university department.
 */
export function Coordinators() {
  const { data, loading, reload } = useLoad('/admin/coordinators');
  const { data: departments } = useLoad('/admin/departments');
  const [modal, setModal] = useState(null);
  const { execute, message, error } = useAction();

  // Filters State
  const [search, setSearch] = useState('');
  const [statusTab, setStatusTab] = useState('ALL');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('name');

  const options = (departments || [])
    .filter((d) => d.active)
    .map((d) => ({ label: d.name, value: d.id }));

  const fields = [
    { name: 'fullName', label: 'Coordinator Full Name', required: true },
    { name: 'email', label: 'Account Email', type: 'email', required: true },
    {
      name: 'password',
      label: 'Initial Strong Password',
      type: 'password',
      required: true
    },
    {
      name: 'departmentId',
      label: 'Assigned Department',
      type: 'select',
      options,
      required: true
    }
  ];

  const editFields = [
    { name: 'fullName', label: 'Coordinator Name', required: true },
    {
      name: 'departmentId',
      label: 'Assigned Department',
      type: 'select',
      options,
      required: true
    },
    { name: 'status', label: 'Account Status', type: 'select', options: yesNo }
  ];

  const coordList = data || [];

  const tabCounts = {
    ALL: coordList.length,
    ACTIVE: coordList.filter((c) => c.user?.status === 'ACTIVE').length,
    DISABLED: coordList.filter((c) => c.user?.status === 'DISABLED').length
  };

  const isFiltered =
    search.trim() !== '' ||
    statusTab !== 'ALL' ||
    deptFilter !== 'ALL' ||
    sortBy !== 'name';

  function resetFilters() {
    setSearch('');
    setStatusTab('ALL');
    setDeptFilter('ALL');
    setSortBy('name');
  }

  const filteredCoords = coordList
    .filter((c) => {
      const status = c.user?.status || 'ACTIVE';
      if (statusTab === 'ACTIVE' && status !== 'ACTIVE') return false;
      if (statusTab === 'DISABLED' && status !== 'DISABLED') return false;

      if (deptFilter !== 'ALL' && c.departmentId !== deptFilter) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const matchName = c.user?.fullName?.toLowerCase().includes(q);
        const matchEmail = c.user?.email?.toLowerCase().includes(q);
        const matchDept = c.department?.name?.toLowerCase().includes(q);
        if (!matchName && !matchEmail && !matchDept) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'name')
        return (a.user?.fullName || '').localeCompare(b.user?.fullName || '');
      if (sortBy === 'dept')
        return (a.department?.name || '').localeCompare(b.department?.name || '');
      if (sortBy === 'email')
        return (a.user?.email || '').localeCompare(b.user?.email || '');
      return 0;
    });

  const columns = [
    { key: 'fullName', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'departmentName', label: 'Department' },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <Badge value={r.status} />
    },
    {
      key: 'id',
      label: 'Actions',
      render: (r) => (
        <div className="mini-actions">
          <button className="mini-btn" onClick={() => setModal(r)}>
            Edit
          </button>
          <button
            className="mini-btn danger"
            onClick={async () => {
              if (
                confirm(
                  `Are you sure you want to permanently delete coordinator "${r.fullName}" (${r.email})? Their login account will also be removed.`
                )
              ) {
                const res = await execute(() =>
                  api.delete(`/admin/coordinators/${r.id}`)
                );
                if (res) reload();
              }
            }}
          >
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <>
      <PageHeading
        eyebrow="University staff"
        title="Coordinator Management"
        description="Assign each placement coordinator to one department."
        action={
          <Button icon={PlusCircle} onClick={() => setModal({})}>
            Add Coordinator
          </Button>
        }
      />

      <Notice message={message} />
      <Notice message={error} type="error" />

      {/* Advanced Filter Toolbar */}
      <div className="filter-panel">
        <div className="filter-pill-row">
          {[
            { id: 'ALL', label: 'All Coordinators' },
            { id: 'ACTIVE', label: 'Active Coordinators' },
            { id: 'DISABLED', label: 'Disabled / Inactive' }
          ].map((tab) => (
            <button
              key={tab.id}
              className={`filter-pill ${statusTab === tab.id ? 'active' : ''}`}
              onClick={() => setStatusTab(tab.id)}
            >
              <span>{tab.label}</span>
              <span className="pill-count">{tabCounts[tab.id] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="filter-inputs-grid">
          <div className="filter-search-wrap">
            <Search size={15} className="search-icon" />
            <input
              type="text"
              placeholder="Search by coordinator name, email, department..."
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
            {(departments || [])
              .filter((d) => d.active)
              .map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
          </select>

          <select
            className="filter-dropdown"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="name">Sort: Coordinator Name (A–Z)</option>
            <option value="dept">Sort: Department (A–Z)</option>
            <option value="email">Sort: Account Email</option>
          </select>

          {isFiltered && (
            <button className="filter-reset-action" onClick={resetFilters}>
              <RotateCcw size={13} /> Reset Filters
            </button>
          )}
        </div>

        <div className="filter-meta-bar">
          <span>
            Showing <strong>{filteredCoords.length}</strong> of <strong>{coordList.length}</strong> coordinators
            {isFiltered && ' (filtered)'}
          </span>
          {isFiltered && <span style={{ color: '#0e7043' }}>✓ Filters Active</span>}
        </div>
      </div>

      {loading ? (
        <Loading />
      ) : filteredCoords.length === 0 ? (
        <Card>
          <div className="filter-empty-state">
            <SlidersHorizontal size={34} style={{ color: '#94a3b8' }} />
            <strong>No matching coordinators found</strong>
            <span>No staff accounts match your current search and filter settings.</span>
            {isFiltered && (
              <div style={{ marginTop: 8 }}>
                <Button variant="outline" icon={RotateCcw} onClick={resetFilters}>
                  Clear All Filters
                </Button>
              </div>
            )}
          </div>
        </Card>
      ) : (
        <Card>
          <DataTable
            rows={filteredCoords.map((c) => ({
              ...c,
              fullName: c.user?.fullName || '—',
              email: c.user?.email || '—',
              status: c.user?.status || 'ACTIVE',
              departmentName: c.department?.name || '—'
            }))}
            columns={columns}
          />
        </Card>
      )}

      {modal && (
        <Modal
          title={modal.id ? 'Edit Coordinator' : 'New Coordinator Account'}
          onClose={() => setModal(null)}
        >
          <CrudForm
            fields={modal.id ? editFields : fields}
            initial={
              modal.id
                ? {
                  ...modal,
                  fullName: modal.user?.fullName || modal.fullName,
                  status: modal.user?.status || modal.status
                }
                : {}
            }
            onSave={(v) =>
              modal.id
                ? api.patch(`/admin/coordinators/${modal.id}`, v)
                : api.post('/admin/coordinators', v)
            }
            onClose={(ok) => {
              setModal(null);
              if (ok) reload();
            }}
          />
          {modal.id && (
            <div style={{ marginTop: 20, paddingTop: 15, borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                variant="danger"
                onClick={async () => {
                  const name = modal.user?.fullName || modal.fullName;
                  if (
                    confirm(
                      `Permanently delete coordinator "${name}"? Their login account will also be removed.`
                    )
                  ) {
                    const res = await execute(() =>
                      api.delete(`/admin/coordinators/${modal.id}`)
                    );
                    setModal(null);
                    if (res) reload();
                  }
                }}
              >
                Permanent Delete Coordinator
              </Button>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}

/**
 * -----------------------------------------------------------------------------
 * 5. JobApprovals
 * -----------------------------------------------------------------------------
 * Review, approve or reject employer job submissions.
 */
export function JobApprovals() {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'ALL';
  const { data, loading, reload } = useLoad('/admin/jobs');
  const [job, setJob] = useState(null);
  const [companyProfile, setCompanyProfile] = useState(null);
  const [reason, setReason] = useState('');
  const { execute, error, message, busy } = useAction();

  // Filters State
  const [search, setSearch] = useState('');
  const [approvalTab, setApprovalTab] = useState(initialTab);
  const [jobTypeFilter, setJobTypeFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam) setApprovalTab(tabParam);
  }, [searchParams]);

  async function review(approval) {
    if (approval === 'REJECTED' && !reason.trim()) return;
    const r = await execute(() =>
      api.patch(`/admin/jobs/${job.id}/review`, { approval, reason })
    );
    if (r) {
      setJob(null);
      reload();
    }
  }

  const jobsList = data || [];

  const tabCounts = {
    ALL: jobsList.length,
    PENDING: jobsList.filter((j) => j.approval === 'PENDING').length,
    APPROVED: jobsList.filter((j) => j.approval === 'APPROVED').length,
    REJECTED: jobsList.filter((j) => j.approval === 'REJECTED').length
  };

  const isFiltered =
    search.trim() !== '' ||
    approvalTab !== 'ALL' ||
    jobTypeFilter !== 'ALL' ||
    sortBy !== 'newest';

  function resetFilters() {
    setSearch('');
    setApprovalTab('ALL');
    setJobTypeFilter('ALL');
    setSortBy('newest');
  }

  const filteredJobs = jobsList
    .filter((j) => {
      if (approvalTab !== 'ALL' && j.approval !== approvalTab) return false;
      if (jobTypeFilter !== 'ALL' && j.jobType !== jobTypeFilter) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const matchTitle = j.title?.toLowerCase().includes(q);
        const matchCompany = j.company?.name?.toLowerCase().includes(q);
        const matchLocation = j.location?.toLowerCase().includes(q);
        if (!matchTitle && !matchCompany && !matchLocation) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
      if (sortBy === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
      if (sortBy === 'deadline') return new Date(a.deadline) - new Date(b.deadline);
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'company') return (a.company?.name || '').localeCompare(b.company?.name || '');
      return 0;
    });

  const columns = [
    {
      key: 'title',
      label: 'Job Title',
      render: (r) => (
        <div>
          <strong style={{ display: 'block', color: '#102438' }}>{r.title}</strong>
          <small className="muted" style={{ fontSize: 11.5 }}>
            Openings: <strong>{r.openings ?? 0}</strong> · {r.jobType}
          </small>
          {r.attachmentFileId && (
            <div style={{ marginTop: 4 }}>
              <JobAttachment job={r} compact={true} />
            </div>
          )}
        </div>
      )
    },
    {
      key: 'companyName',
      label: 'Company',
      render: (r) => (
        <div>
          <strong style={{ display: 'block', color: '#0f233a' }}>{r.companyName}</strong>
          <button
            type="button"
            className="mini-btn"
            style={{ marginTop: 4, fontSize: 11, padding: '2px 8px' }}
            onClick={() => setCompanyProfile(r.company)}
          >
            View Company Profile
          </button>
        </div>
      )
    },
    {
      key: 'deadlineText',
      label: 'Deadline',
      render: (r) => {
        const isExpired = new Date(r.deadline).getTime() < Date.now();
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <span style={{ fontWeight: 600, color: isExpired ? '#b91c1c' : '#334155' }}>
              {r.deadlineText}
            </span>
            {isExpired ? (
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
                  padding: '2px 8px',
                  borderRadius: 999,
                  width: 'fit-content'
                }}
              >
                <AlertCircle size={10} /> Deadline Passed / Closed
              </span>
            ) : (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 10.5,
                  fontWeight: 600,
                  background: '#ecfdf5',
                  color: '#065f46',
                  border: '1px solid #a7f3d0',
                  padding: '2px 8px',
                  borderRadius: 999,
                  width: 'fit-content'
                }}
              >
                Open / Active
              </span>
            )}
          </div>
        );
      }
    },
    {
      key: 'approval',
      label: 'Approval',
      render: (r) => <Badge value={r.approval} />
    },
    {
      key: 'id',
      label: 'Actions',
      render: (r) => (
        <div className="mini-actions">
          <button className="mini-btn" onClick={() => setJob(r)}>
            View Details
          </button>
          <button
            className="mini-btn danger"
            onClick={async () => {
              if (
                confirm(
                  `Are you sure you want to permanently delete job "${r.title}"? All student applications for this job will also be removed.`
                )
              ) {
                const res = await execute(() =>
                  api.delete(`/admin/jobs/${r.id}`)
                );
                if (res) reload();
              }
            }}
          >
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <>
      <PageHeading
        eyebrow="Recruitment governance"
        title="Job Posting Approvals"
        description="Review company submissions before they become visible to eligible students."
      />

      <Notice message={message} />
      <Notice message={error} type="error" />

      {/* Advanced Filter Toolbar */}
      <div className="filter-panel">
        <div className="filter-pill-row">
          {[
            { id: 'ALL', label: 'All Postings' },
            { id: 'PENDING', label: 'Pending Review' },
            { id: 'APPROVED', label: 'Approved' },
            { id: 'REJECTED', label: 'Rejected' }
          ].map((tab) => (
            <button
              key={tab.id}
              className={`filter-pill ${approvalTab === tab.id ? 'active' : ''}`}
              onClick={() => setApprovalTab(tab.id)}
            >
              <span>{tab.label}</span>
              <span
                className="pill-count"
                style={
                  tab.id === 'PENDING' && tabCounts.PENDING > 0 && approvalTab !== 'PENDING'
                    ? { background: '#fef3c7', color: '#b45309' }
                    : {}
                }
              >
                {tabCounts[tab.id] ?? 0}
              </span>
            </button>
          ))}
        </div>

        <div className="filter-inputs-grid">
          <div className="filter-search-wrap">
            <Search size={15} className="search-icon" />
            <input
              type="text"
              placeholder="Search by job title, recruiting company, location..."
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
            value={jobTypeFilter}
            onChange={(e) => setJobTypeFilter(e.target.value)}
          >
            <option value="ALL">All Job Types</option>
            <option value="Full Time">Full Time</option>
            <option value="Internship">Internship</option>
            <option value="Part Time">Part Time</option>
            <option value="Contract">Contract</option>
          </select>

          <select
            className="filter-dropdown"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="newest">Sort: Submission Date (Newest)</option>
            <option value="oldest">Sort: Submission Date (Oldest)</option>
            <option value="deadline">Sort: Deadline Soonest</option>
            <option value="title">Sort: Job Title (A–Z)</option>
            <option value="company">Sort: Company Name (A–Z)</option>
          </select>

          {isFiltered && (
            <button className="filter-reset-action" onClick={resetFilters}>
              <RotateCcw size={13} /> Reset Filters
            </button>
          )}
        </div>

        <div className="filter-meta-bar">
          <span>
            Showing <strong>{filteredJobs.length}</strong> of <strong>{jobsList.length}</strong> submissions
            {isFiltered && ' (filtered)'}
          </span>
          {isFiltered && <span style={{ color: '#0e7043' }}>✓ Filters Active</span>}
        </div>
      </div>

      {loading ? (
        <Loading />
      ) : filteredJobs.length === 0 ? (
        <Card>
          <div className="filter-empty-state">
            <SlidersHorizontal size={34} style={{ color: '#94a3b8' }} />
            <strong>No matching job submissions found</strong>
            <span>No recruitment drives match your current search and filter combination.</span>
            {isFiltered && (
              <div style={{ marginTop: 8 }}>
                <Button variant="outline" icon={RotateCcw} onClick={resetFilters}>
                  Clear All Filters
                </Button>
              </div>
            )}
          </div>
        </Card>
      ) : (
        <Card>
          <DataTable
            rows={filteredJobs.map((j) => ({
              ...j,
              companyName: j.company?.name || '—',
              deadlineText: new Date(j.deadline).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
              })
            }))}
            columns={columns}
          />
        </Card>
      )}

      {job && (
        <Modal
          title={job.title}
          onClose={() => setJob(null)}
          extra={
            <button
              type="button"
              className="mini-btn"
              onClick={() => setCompanyProfile(job.company)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <Building2 size={13} /> Company Profile
            </button>
          }
        >
          <p className="muted">
            {job.company.name} · {job.location} · {job.jobType} · {job.workMode}
          </p>
          <p style={{ whiteSpace: 'pre-wrap', fontSize: 13, lineHeight: 1.8 }}>
            {job.description}
          </p>

          <JobAttachment job={job} />

          <div className="info-grid">
            <div className="info-pair">
              <small>Salary</small>
              <strong>
                {job.salaryMin ?? '—'}–{job.salaryMax ?? '—'} {job.salaryUnit}
              </strong>
            </div>
            <div className="info-pair">
              <small>Number of Openings</small>
              <strong>{job.openings ?? 0}</strong>
            </div>
            <div className="info-pair">
              <small>Deadline</small>
              <strong style={{ color: new Date(job.deadline).getTime() < Date.now() ? '#b91c1c' : undefined }}>
                <DateFmt value={job.deadline} />
                {new Date(job.deadline).getTime() < Date.now() && (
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
                      padding: '1px 7px',
                      borderRadius: 999,
                      marginLeft: 6
                    }}
                  >
                    <AlertCircle size={10} /> Deadline Passed / Closed
                  </span>
                )}
              </strong>
            </div>
            <div className="info-pair">
              <small>Target Departments</small>
              <strong>{job.departments.length || 'ALL'}</strong>
            </div>
            <div className="info-pair">
              <small>Target Programmes</small>
              <strong>{job.programmes.length || 'ALL'}</strong>
            </div>
          </div>

          {job.approval === 'PENDING' ? (
            <>
              <label className="form-field">
                <span>Reason for rejection (if rejecting)</span>
                <textarea
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </label>
              <div className="form-actions">
                <Button
                  variant="danger"
                  disabled={!reason.trim() || busy}
                  onClick={() => review('REJECTED')}
                >
                  Reject
                </Button>
                <Button disabled={busy} onClick={() => review('APPROVED')}>
                  Approve Job
                </Button>
              </div>
            </>
          ) : (
            <Badge value={job.approval} />
          )}

          <div style={{ marginTop: 20, paddingTop: 15, borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end' }}>
            <Button
              variant="danger"
              disabled={busy}
              onClick={async () => {
                if (
                  confirm(
                    `Are you sure you want to permanently delete job "${job.title}" and all its student applications?`
                  )
                ) {
                  const res = await execute(() =>
                    api.delete(`/admin/jobs/${job.id}`)
                  );
                  setJob(null);
                  if (res) reload();
                }
              }}
            >
              Permanent Delete Job
            </Button>
          </div>
        </Modal>
      )}
      {companyProfile && (
        <CompanyProfileModal
          company={companyProfile}
          onClose={() => setCompanyProfile(null)}
        />
      )}
    </>
  );
}

/**
 * -----------------------------------------------------------------------------
 * 6. AdminReports
 * -----------------------------------------------------------------------------
 * Deep-dive institutional reports with Excel export.
 */
export function AdminReports() {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'ALL';
  const { data, loading } = useLoad('/admin/reports');
  const [analyticsTab, setAnalyticsTab] = useState(
    searchParams.get('tab') ? 'DRILLDOWN' : 'DEPARTMENT'
  );
  const [progLevelFilter, setProgLevelFilter] = useState('ALL');
  const [department, setDepartment] = useState(null);
  const [programme, setProgramme] = useState(null);
  const [year, setYear] = useState(null);

  // Departments Overview Filter States
  const [deptSearch, setDeptSearch] = useState('');
  const [deptTab, setDeptTab] = useState(initialTab);
  const [deptSort, setDeptSort] = useState('placed_desc');

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam) {
      setDeptTab(tabParam);
      setAnalyticsTab('DRILLDOWN');
    }
  }, [searchParams]);

  // Programme Search Filter
  const [progSearch, setProgSearch] = useState('');

  // Detailed Offers Table Filter States
  const [offerSearch, setOfferSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('ALL');
  const [offerSort, setOfferSort] = useState('newest');

  const query = new URLSearchParams();
  if (department) query.set('departmentId', department.id);
  if (programme) query.set('programmeId', programme.id);
  if (year) query.set('year', year);

  const { data: detail, loading: detailLoading } = useLoad(
    `/admin/reports?${query}`
  );
  const departments = data?.departments || [];
  const p = department?.programmes.find((x) => x.id === programme?.id);

  // Tab counts for departments overview
  const deptTabCounts = {
    ALL: departments.length,
    WITH_PLACED: departments.filter((d) => (d.placed || 0) > 0).length,
    ZERO_PLACED: departments.filter((d) => (d.placed || 0) === 0).length
  };

  const isDeptFiltered =
    deptSearch.trim() !== '' ||
    deptTab !== 'ALL' ||
    deptSort !== 'placed_desc';

  function resetDeptFilters() {
    setDeptSearch('');
    setDeptTab('ALL');
    setDeptSort('placed_desc');
  }

  const filteredDepts = departments
    .filter((d) => {
      const placed = d.placed || 0;
      if (deptTab === 'WITH_PLACED' && placed === 0) return false;
      if (deptTab === 'ZERO_PLACED' && placed > 0) return false;

      if (deptSearch.trim()) {
        const q = deptSearch.toLowerCase();
        const matchName = d.name?.toLowerCase().includes(q);
        const matchCode = d.code?.toLowerCase().includes(q);
        if (!matchName && !matchCode) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (deptSort === 'placed_desc') return (b.placed || 0) - (a.placed || 0);
      if (deptSort === 'placed_asc') return (a.placed || 0) - (b.placed || 0);
      if (deptSort === 'name') return (a.name || '').localeCompare(b.name || '');
      return 0;
    });

  // Programmes filter
  const filteredProgrammes = (department?.programmes || []).filter((pr) => {
    if (!progSearch.trim()) return true;
    return pr.name?.toLowerCase().includes(progSearch.toLowerCase());
  });

  // Detailed offers filter
  const rawRows = detail?.rows || [];
  const uniqueCompanies = Array.from(
    new Set(rawRows.map((r) => r.company).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));

  const isOffersFiltered =
    offerSearch.trim() !== '' ||
    companyFilter !== 'ALL' ||
    offerSort !== 'newest';

  function resetOfferFilters() {
    setOfferSearch('');
    setCompanyFilter('ALL');
    setOfferSort('newest');
  }

  const filteredOffers = rawRows
    .filter((r) => {
      if (companyFilter !== 'ALL' && r.company !== companyFilter) return false;

      if (offerSearch.trim()) {
        const q = offerSearch.toLowerCase();
        const matchReg = r.registrationNo?.toLowerCase().includes(q);
        const matchName = r.name?.toLowerCase().includes(q);
        const matchEmail = r.email?.toLowerCase().includes(q);
        const matchCompany = r.company?.toLowerCase().includes(q);
        const matchJob = r.job?.toLowerCase().includes(q);
        if (!matchReg && !matchName && !matchEmail && !matchCompany && !matchJob)
          return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (offerSort === 'newest') return new Date(b.date || 0) - new Date(a.date || 0);
      if (offerSort === 'oldest') return new Date(a.date || 0) - new Date(b.date || 0);
      if (offerSort === 'name') return (a.name || '').localeCompare(b.name || '');
      if (offerSort === 'company') return (a.company || '').localeCompare(b.company || '');
      if (offerSort === 'job') return (a.job || '').localeCompare(b.job || '');
      return 0;
    });

  const detailColumns = [
    { key: 'registrationNo', label: 'Reg. No.' },
    { key: 'name', label: 'Student' },
    { key: 'gender', label: 'Gender', render: (r) => r.gender || '—' },
    { key: 'email', label: 'Email' },
    { key: 'company', label: 'Company' },
    { key: 'job', label: 'Job Title' },
    { key: 'salary', label: 'Salary', render: (r) => r.salary || '—' },
    {
      key: 'offerStatus',
      label: 'Offer Status',
      render: (r) => <Badge value={r.offerStatus || 'PENDING'} />
    },
    {
      key: 'date',
      label: 'Selected At',
      render: (r) => (r.date ? <DateFmt value={r.date} /> : '—')
    }
  ];

  const byDepartment = data?.byDepartment || departments || [];
  const byProgramme = (data?.byProgramme || []).filter(
    (pr) => progLevelFilter === 'ALL' || pr.level === progLevelFilter
  );
  const byYear = data?.byYear || [];

  return (
    <>
      <PageHeading
        eyebrow="Placement intelligence"
        title="Placement Analytics & Reports"
        description="Department-wise, Programme-wise, and Year-wise placement analytics with interactive drill-down and Excel export."
        action={
          <ExportButton
            onClick={() =>
              download(
                `/admin/reports/export?${query}`,
                'university_placement_report.xlsx'
              )
            }
          />
        }
      />

      {/* Top Analytics Dimension Switcher */}
      <div className="filter-panel" style={{ marginBottom: 18 }}>
        <div className="filter-pill-row">
          {[
            { id: 'DEPARTMENT', label: 'Department-Wise Analytics', count: byDepartment.length },
            { id: 'PROGRAMME', label: 'Programme-Wise Analytics', count: (data?.byProgramme || []).length },
            { id: 'YEAR', label: 'Year-Wise Analytics', count: byYear.length },
            { id: 'DRILLDOWN', label: 'Interactive Drill-Down & Offers', count: detail?.selectedOffers ?? 0 }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`filter-pill ${analyticsTab === tab.id ? 'active' : ''}`}
              onClick={() => setAnalyticsTab(tab.id)}
            >
              <span>{tab.label}</span>
              <span className="pill-count">{tab.count}</span>
            </button>
          ))}
        </div>
      </div>

      {loading || detailLoading ? (
        <Loading />
      ) : (
        <>
          <StatGrid
            items={[
              {
                value: detail?.uniquePlaced,
                label: 'Placed Students',
                icon: 'students'
              },
              {
                value: detail?.selectedOffers,
                label: 'Total Selected Offers',
                icon: 'reports'
              },
              {
                value: detail?.acceptedOffers ?? 0,
                label: 'Offers Accepted',
                icon: 'approvals'
              }
            ]}
          />

          {analyticsTab === 'DEPARTMENT' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 18 }}>
              <Card title="Department-Wise Placement Analytics">
                {byDepartment.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={byDepartment} margin={{ top: 10, right: 16, bottom: 32, left: 0 }}>
                      <CartesianGrid vertical={false} stroke="#edf0f5" />
                      <XAxis dataKey="name" tick={{ fontSize: 10.5 }} angle={-20} textAnchor="end" height={66} />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="students" name="Total Students" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="appliedStudents" name="Applied Students" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="placed" name="Unique Placed" fill="#167d8d" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="acceptedOffers" name="Accepted Offers" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <Empty title="No department analytics available" />
                )}
              </Card>
              <Card title="Department-Wise Performance Table">
                <DataTable
                  rows={byDepartment}
                  columns={[
                    { key: 'name', label: 'Department' },
                    { key: 'students', label: 'Total Students' },
                    { key: 'appliedStudents', label: 'Applied Students' },
                    { key: 'placed', label: 'Unique Placed' },
                    { key: 'offers', label: 'Selected Offers' },
                    { key: 'acceptedOffers', label: 'Accepted Offers' },
                    {
                      key: 'placementRate',
                      label: 'Placement Rate',
                      render: (r) => <strong>{r.placementRate ?? 0}%</strong>
                    }
                  ]}
                />
              </Card>
            </div>
          )}

          {analyticsTab === 'PROGRAMME' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 18 }}>
              <Card
                title="Programme-Wise Placement Analytics"
                action={
                  <div className="mini-actions" style={{ display: 'flex', gap: 6 }}>
                    {['ALL', 'UG', 'PG'].map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        className={`mini-btn ${progLevelFilter === lvl ? 'primary' : ''}`}
                        onClick={() => setProgLevelFilter(lvl)}
                      >
                        {lvl === 'ALL' ? 'All Degrees' : `${lvl} Only`}
                      </button>
                    ))}
                  </div>
                }
              >
                {byProgramme.length > 0 ? (
                  <ResponsiveContainer width="100%" height={310}>
                    <BarChart data={byProgramme} margin={{ top: 10, right: 16, bottom: 42, left: 0 }}>
                      <CartesianGrid vertical={false} stroke="#edf0f5" />
                      <XAxis dataKey="name" tick={{ fontSize: 9.5 }} angle={-22} textAnchor="end" height={80} />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="students" name="Total Students" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="placed" name="Unique Placed" fill="#0284c7" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="acceptedOffers" name="Accepted Offers" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <Empty title="No programme analytics available" />
                )}
              </Card>
              <Card title="Programme-Wise Performance Table">
                <DataTable
                  rows={byProgramme}
                  columns={[
                    { key: 'name', label: 'Programme' },
                    { key: 'departmentName', label: 'Department' },
                    { key: 'level', label: 'Level', render: (r) => <Badge value={r.level} /> },
                    { key: 'students', label: 'Total Students' },
                    { key: 'appliedStudents', label: 'Applied' },
                    { key: 'placed', label: 'Placed' },
                    { key: 'offers', label: 'Offers' },
                    { key: 'acceptedOffers', label: 'Accepted' },
                    {
                      key: 'placementRate',
                      label: 'Placement Rate',
                      render: (r) => <strong>{r.placementRate ?? 0}%</strong>
                    }
                  ]}
                />
              </Card>
            </div>
          )}

          {analyticsTab === 'YEAR' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 18 }}>
              <Card title="Passing-Out Year-Wise Placement Analytics">
                {byYear.length > 0 ? (
                  <ResponsiveContainer width="100%" height={290}>
                    <BarChart data={byYear}>
                      <CartesianGrid vertical={false} stroke="#edf0f5" />
                      <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="students" name="Total Students" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="appliedStudents" name="Applied Students" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="placed" name="Unique Placed" fill="#167d8d" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="acceptedOffers" name="Accepted Offers" fill="#eab64f" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <Empty title="No batch year data available" />
                )}
              </Card>
              <Card title="Year-Wise Batch Performance Table">
                <DataTable
                  rows={byYear}
                  columns={[
                    { key: 'year', label: 'Passing-Out Year' },
                    { key: 'students', label: 'Total Students' },
                    { key: 'appliedStudents', label: 'Applied Students' },
                    { key: 'placed', label: 'Unique Placed' },
                    { key: 'offers', label: 'Selected Offers' },
                    { key: 'acceptedOffers', label: 'Accepted Offers' },
                    {
                      key: 'placementRate',
                      label: 'Placement Rate',
                      render: (r) => <strong>{r.placementRate ?? 0}%</strong>
                    }
                  ]}
                />
              </Card>
            </div>
          )}

          {analyticsTab === 'DRILLDOWN' && (
            <>
              <div
                className="filters-bar"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                  padding: '10px 14px',
                  background: '#f8fafc',
                  borderRadius: 10,
                  border: '1px solid #e2e8f0',
                  marginBottom: 18
                }}
              >
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: '#64748b',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}
                >
                  Scope:
                </span>
                <button
                  className={`mini-btn ${!department ? 'primary' : ''}`}
                  onClick={() => {
                    setDepartment(null);
                    setProgramme(null);
                    setYear(null);
                    setProgSearch('');
                  }}
                >
                  All Departments
                </button>
                {department && (
                  <>
                    <span style={{ color: '#94a3b8' }}>›</span>
                    <button
                      className={`mini-btn ${department && !programme ? 'primary' : ''}`}
                      onClick={() => {
                        setProgramme(null);
                        setYear(null);
                        setProgSearch('');
                      }}
                    >
                      {department.name}
                    </button>
                  </>
                )}
                {programme && (
                  <>
                    <span style={{ color: '#94a3b8' }}>›</span>
                    <button
                      className={`mini-btn ${programme && !year ? 'primary' : ''}`}
                      onClick={() => setYear(null)}
                    >
                      {programme.name}
                    </button>
                  </>
                )}
                {year && (
                  <>
                    <span style={{ color: '#94a3b8' }}>›</span>
                    <Badge value={`Passing-Out Year: ${year}`} />
                  </>
                )}
              </div>

              {!department ? (
                <>
                  {/* Department search and filters */}
                  <div className="filter-panel">
                    <div className="filter-pill-row">
                      {[
                        { id: 'ALL', label: 'All Departments' },
                        { id: 'WITH_PLACED', label: 'With Placed Students' },
                        { id: 'ZERO_PLACED', label: 'Zero Placements' }
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          className={`filter-pill ${deptTab === tab.id ? 'active' : ''}`}
                          onClick={() => setDeptTab(tab.id)}
                        >
                          <span>{tab.label}</span>
                          <span className="pill-count">{deptTabCounts[tab.id] ?? 0}</span>
                        </button>
                      ))}
                    </div>

                    <div className="filter-inputs-grid">
                      <div className="filter-search-wrap">
                        <Search size={15} className="search-icon" />
                        <input
                          type="text"
                          placeholder="Search department name or code..."
                          value={deptSearch}
                          onChange={(e) => setDeptSearch(e.target.value)}
                        />
                        {deptSearch && (
                          <button className="filter-search-clear" onClick={() => setDeptSearch('')}>
                            <X size={14} />
                          </button>
                        )}
                      </div>

                      <select
                        className="filter-dropdown"
                        value={deptSort}
                        onChange={(e) => setDeptSort(e.target.value)}
                      >
                        <option value="placed_desc">Sort: Most Placed Students</option>
                        <option value="placed_asc">Sort: Least Placed Students</option>
                        <option value="name">Sort: Department Name (A–Z)</option>
                      </select>

                      {isDeptFiltered && (
                        <button className="filter-reset-action" onClick={resetDeptFilters}>
                          <RotateCcw size={13} /> Reset Filters
                        </button>
                      )}
                    </div>

                    <div className="filter-meta-bar">
                      <span>
                        Showing <strong>{filteredDepts.length}</strong> of <strong>{departments.length}</strong> departments
                        {isDeptFiltered && ' (filtered)'}
                      </span>
                      {isDeptFiltered && <span style={{ color: '#0e7043' }}>✓ Filters Active</span>}
                    </div>
                  </div>

                  {filteredDepts.length === 0 ? (
                    <Card>
                      <div className="filter-empty-state">
                        <SlidersHorizontal size={34} style={{ color: '#94a3b8' }} />
                        <strong>No matching departments found</strong>
                        <span>No university departments match your current filter criteria.</span>
                        {isDeptFiltered && (
                          <div style={{ marginTop: 8 }}>
                            <Button variant="outline" icon={RotateCcw} onClick={resetDeptFilters}>
                              Clear Department Filters
                            </Button>
                          </div>
                        )}
                      </div>
                    </Card>
                  ) : (
                    <div className="item-cards">
                      {filteredDepts.map((d) => (
                        <button
                          key={d.id}
                          className="item-card"
                          style={{ textAlign: 'left' }}
                          onClick={() => {
                            setDepartment(d);
                            setProgramme(null);
                            setYear(null);
                          }}
                        >
                          <GraduationCap color="#167d8d" />
                          <h3>{d.name}</h3>
                          <p>{d.placed} placed students</p>
                          <span className="file-link">
                            View Programmes <ChevronRight size={17} />
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : !programme ? (
                <>
                  {department.programmes?.length > 4 && (
                    <div style={{ marginBottom: 14 }}>
                      <div className="filter-search-wrap" style={{ maxWidth: 360 }}>
                        <Search size={15} className="search-icon" />
                        <input
                          type="text"
                          placeholder={`Search ${department.name} programmes...`}
                          value={progSearch}
                          onChange={(e) => setProgSearch(e.target.value)}
                        />
                        {progSearch && (
                          <button className="filter-search-clear" onClick={() => setProgSearch('')}>
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                  <div className="item-cards">
                    {filteredProgrammes.map((pr) => (
                      <button
                        key={pr.id}
                        className="item-card"
                        style={{ textAlign: 'left' }}
                        onClick={() => {
                          setProgramme(pr);
                          setYear(null);
                        }}
                      >
                        <Building2 color="#167d8d" />
                        <h3>{pr.name}</h3>
                        <p>{pr.placed} placed students</p>
                        <span className="file-link">
                          View Passing-Out Years <ChevronRight size={17} />
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              ) : !year ? (
                <div className="item-cards">
                  {!p?.years?.length ? (
                    <Empty title="No passing-out years with selected students" />
                  ) : (
                    p.years.map((y) => (
                      <button
                        className="item-card"
                        key={y}
                        onClick={() => setYear(y)}
                      >
                        <h3>Passing-Out Year: {y}</h3>
                        <span className="file-link">
                          View Results <ChevronRight size={17} />
                        </span>
                      </button>
                    ))
                  )}
                </div>
              ) : null}

              <Card
                title={
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      width: '100%',
                      flexWrap: 'wrap',
                      gap: 10
                    }}
                  >
                    <span>Selected Offers — Detailed Results</span>
                    <span style={{ fontSize: 13, fontWeight: 500, color: '#64748b' }}>
                      {filteredOffers.length} {filteredOffers.length === 1 ? 'record' : 'records'}
                    </span>
                  </div>
                }
              >
                {/* Filter toolbar for Detailed Offers */}
                <div className="filter-panel" style={{ margin: '0 0 16px 0' }}>
                  <div className="filter-inputs-grid">
                    <div className="filter-search-wrap">
                      <Search size={15} className="search-icon" />
                      <input
                        type="text"
                        placeholder="Search candidate name, reg no, email, recruiting company, job..."
                        value={offerSearch}
                        onChange={(e) => setOfferSearch(e.target.value)}
                      />
                      {offerSearch && (
                        <button className="filter-search-clear" onClick={() => setOfferSearch('')}>
                          <X size={14} />
                        </button>
                      )}
                    </div>

                    <select
                      className="filter-dropdown"
                      value={companyFilter}
                      onChange={(e) => setCompanyFilter(e.target.value)}
                    >
                      <option value="ALL">All Recruiting Companies ({uniqueCompanies.length})</option>
                      {uniqueCompanies.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>

                    <select
                      className="filter-dropdown"
                      value={offerSort}
                      onChange={(e) => setOfferSort(e.target.value)}
                    >
                      <option value="newest">Sort: Selected Date (Newest)</option>
                      <option value="oldest">Sort: Selected Date (Oldest)</option>
                      <option value="name">Sort: Student Name (A–Z)</option>
                      <option value="company">Sort: Company Name (A–Z)</option>
                      <option value="job">Sort: Job Title (A–Z)</option>
                    </select>

                    {isOffersFiltered && (
                      <button className="filter-reset-action" onClick={resetOfferFilters}>
                        <RotateCcw size={13} /> Reset Filters
                      </button>
                    )}
                  </div>

                  <div className="filter-meta-bar">
                    <span>
                      Showing <strong>{filteredOffers.length}</strong> of <strong>{rawRows.length}</strong> selected offers
                      {isOffersFiltered && ' (filtered)'}
                    </span>
                    {isOffersFiltered && <span style={{ color: '#0e7043' }}>✓ Filters Active</span>}
                  </div>
                </div>

                {filteredOffers.length === 0 ? (
                  <div className="filter-empty-state">
                    <SlidersHorizontal size={34} style={{ color: '#94a3b8' }} />
                    <strong>No matching placement offers found</strong>
                    <span>Try adjusting your search keywords or company filter.</span>
                    {isOffersFiltered && (
                      <div style={{ marginTop: 8 }}>
                        <Button variant="outline" icon={RotateCcw} onClick={resetOfferFilters}>
                          Clear Offers Filter
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  <DataTable rows={filteredOffers} columns={detailColumns} />
                )}
              </Card>
            </>
          )}
        </>
      )}
    </>
  );
}

/**
 * -----------------------------------------------------------------------------
 * 7. AdminAnnouncements
 * -----------------------------------------------------------------------------
 * Full-access university announcement management with audience targeting
 * (Students, Coordinators, Both), particular department selection, and
 * PDF / Image attachments.
 */
const audienceLabels = {
  STUDENTS: 'Students Only',
  COORDINATORS: 'Coordinators Only',
  BOTH: 'Students & Coordinators'
};

function AdminAnnouncementForm({ initial, departments, onClose }) {
  const initialDeptIds = (initial?.targetDepartments || []).map((t) => t.departmentId);
  const [title, setTitle] = useState(initial?.title || '');
  const [body, setBody] = useState(initial?.body || '');
  const [audience, setAudience] = useState(initial?.audience || 'BOTH');
  const [deptScope, setDeptScope] = useState(initialDeptIds.length > 0 ? 'SELECTED' : 'ALL');
  const [departmentIds, setDepartmentIds] = useState(initialDeptIds);
  const [published, setPublished] = useState(initial?.published !== false);
  const [attachment, setAttachment] = useState({
    attachmentFileId: initial?.attachmentFileId || null,
    attachmentName: initial?.attachmentName || null,
    attachmentMime: initial?.attachmentMime || null
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  function toggleDept(id) {
    setDepartmentIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function submit(e) {
    e.preventDefault();
    setErr('');

    if (deptScope === 'SELECTED' && departmentIds.length === 0) {
      setErr('Please select at least one department or choose "All Departments".');
      return;
    }

    setBusy(true);
    try {
      const payload = {
        title,
        body,
        audience,
        departmentIds: deptScope === 'SELECTED' ? departmentIds : [],
        published,
        attachmentFileId: attachment.attachmentFileId || null
      };

      if (initial?.id) {
        await api.patch(`/admin/announcements/${initial.id}`, payload);
      } else {
        await api.post('/admin/announcements', payload);
      }
      onClose(true);
    } catch (ex) {
      setErr(errorText(ex));
    } finally {
      setBusy(false);
    }
  }

  const activeDepts = (departments || []).filter((d) => d.active !== false);

  return (
    <form onSubmit={submit}>
      <label className="form-field" style={{ marginBottom: 14 }}>
        <span>
          Title <em>*</em>
        </span>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. TCS Campus Recruitment Drive Circular"
        />
      </label>

      <div style={{ marginBottom: 14 }}>
        <span
          style={{
            display: 'block',
            fontSize: 12.5,
            fontWeight: 700,
            color: '#102438',
            marginBottom: 8
          }}
        >
          Send To (Audience) <em style={{ color: '#dc2626' }}>*</em>
        </span>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: 8
          }}
        >
          {[
            { value: 'STUDENTS', label: 'Students Only', sub: 'Direct to students' },
            { value: 'COORDINATORS', label: 'Coordinators Only', sub: 'Staff / Coordinators' },
            { value: 'BOTH', label: 'Both', sub: 'Students & Coordinators' }
          ].map((opt) => {
            const active = audience === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setAudience(opt.value)}
                style={{
                  textAlign: 'left',
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: active ? '2px solid #167d8d' : '1px solid #d5e0ea',
                  background: active ? '#eef9fb' : '#ffffff',
                  cursor: 'pointer'
                }}
              >
                <strong style={{ display: 'block', fontSize: 13, color: '#0f233a' }}>
                  {opt.label}
                </strong>
                <small style={{ fontSize: 11.5, color: '#5a6f82' }}>{opt.sub}</small>
              </button>
            );
          })}
        </div>
      </div>

      <div
        style={{
          marginBottom: 14,
          padding: 12,
          borderRadius: 10,
          border: '1px solid #e3ebf3',
          background: '#f8fbfd'
        }}
      >
        <span
          style={{
            display: 'block',
            fontSize: 12.5,
            fontWeight: 700,
            color: '#102438',
            marginBottom: 8
          }}
        >
          Target Departments
        </span>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: deptScope === 'SELECTED' ? 10 : 0 }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
            <input
              type="radio"
              name="deptScope"
              checked={deptScope === 'ALL'}
              onChange={() => setDeptScope('ALL')}
            />
            <strong>All Departments</strong>
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
            <input
              type="radio"
              name="deptScope"
              checked={deptScope === 'SELECTED'}
              onChange={() => setDeptScope('SELECTED')}
            />
            <strong>Particular Department(s)</strong>
          </label>
        </div>

        {deptScope === 'SELECTED' && (
          <div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <button
                type="button"
                className="mini-btn"
                onClick={() => setDepartmentIds(activeDepts.map((d) => d.id))}
              >
                Select All
              </button>
              <button
                type="button"
                className="mini-btn"
                onClick={() => setDepartmentIds([])}
              >
                Clear
              </button>
              <small className="muted" style={{ alignSelf: 'center' }}>
                {departmentIds.length} selected
              </small>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                gap: 6,
                maxHeight: 170,
                overflowY: 'auto',
                padding: 8,
                borderRadius: 8,
                background: '#ffffff',
                border: '1px solid #e2e8f0'
              }}
            >
              {activeDepts.map((d) => (
                <label
                  key={d.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 12.5,
                    cursor: 'pointer'
                  }}
                >
                  <input
                    type="checkbox"
                    checked={departmentIds.includes(d.id)}
                    onChange={() => toggleDept(d.id)}
                  />
                  <span>
                    {d.name}
                    {d.code ? ` (${d.code})` : ''}
                  </span>
                </label>
              ))}
              {!activeDepts.length && (
                <small className="muted">No active departments available.</small>
              )}
            </div>
          </div>
        )}
      </div>

      <label className="form-field" style={{ marginBottom: 12 }}>
        <span>
          Announcement Message <em>*</em>
        </span>
        <textarea
          rows={5}
          required
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write the circular details, dates, venue, or instructions..."
        />
      </label>

      <AnnouncementAttachmentPicker value={attachment} onChange={setAttachment} />

      <label
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          fontSize: 13,
          fontWeight: 600,
          marginBottom: 14,
          cursor: 'pointer'
        }}
      >
        <input
          type="checkbox"
          checked={published}
          onChange={(e) => setPublished(e.target.checked)}
        />
        Publish Immediately
      </label>

      <Notice message={err} type="error" />

      <div className="form-actions">
        <Button type="button" variant="ghost" onClick={() => onClose(false)}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy}>
          {busy ? 'Saving...' : initial?.id ? 'Update Announcement' : 'Send Announcement'}
        </Button>
      </div>
    </form>
  );
}

export function AdminAnnouncements() {
  const { data, loading, reload } = useLoad('/admin/announcements');
  const { data: departments } = useLoad('/admin/departments');
  const [modal, setModal] = useState(null);
  const [viewing, setViewing] = useState(null);
  const { execute, error, message } = useAction();

  // Filters State
  const [search, setSearch] = useState('');
  const [announcementTab, setAnnouncementTab] = useState('ALL');
  const [audienceFilter, setAudienceFilter] = useState('ALL');
  const [scopeFilter, setScopeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');

  const rawList = data || [];
  const announcementsList = rawList.map((a) => ({
    ...a,
    audienceLabel: audienceLabels[a.audience] || a.audience,
    departmentsLabel:
      a.targetDepartments?.length > 0
        ? a.targetDepartments.map((t) => t.department?.name || 'Dept').join(', ')
        : 'All Departments',
    hasAttachment: Boolean(a.attachmentFileId),
    readsCount: a._count?.reads ?? 0
  }));

  const tabCounts = {
    ALL: announcementsList.length,
    BOTH: announcementsList.filter((a) => a.audience === 'BOTH').length,
    STUDENTS: announcementsList.filter((a) => a.audience === 'STUDENTS').length,
    COORDINATORS: announcementsList.filter((a) => a.audience === 'COORDINATORS').length,
    WITH_ATTACHMENT: announcementsList.filter((a) => a.hasAttachment).length,
    PUBLISHED: announcementsList.filter((a) => a.published).length,
    DRAFT: announcementsList.filter((a) => !a.published).length
  };

  const isFiltered =
    search.trim() !== '' ||
    announcementTab !== 'ALL' ||
    audienceFilter !== 'ALL' ||
    scopeFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    sortBy !== 'newest';

  function resetFilters() {
    setSearch('');
    setAnnouncementTab('ALL');
    setAudienceFilter('ALL');
    setScopeFilter('ALL');
    setStatusFilter('ALL');
    setSortBy('newest');
  }

  const filteredAnnouncements = announcementsList
    .filter((a) => {
      // Tab pill filter
      if (announcementTab === 'BOTH' && a.audience !== 'BOTH') return false;
      if (announcementTab === 'STUDENTS' && a.audience !== 'STUDENTS') return false;
      if (announcementTab === 'COORDINATORS' && a.audience !== 'COORDINATORS') return false;
      if (announcementTab === 'WITH_ATTACHMENT' && !a.hasAttachment) return false;
      if (announcementTab === 'PUBLISHED' && !a.published) return false;
      if (announcementTab === 'DRAFT' && a.published) return false;

      // Dropdown filters
      if (audienceFilter !== 'ALL' && a.audience !== audienceFilter) return false;

      if (scopeFilter === 'CAMPUS' && (a.targetDepartments?.length || 0) > 0) return false;
      if (scopeFilter === 'TARGETED' && (a.targetDepartments?.length || 0) === 0) return false;

      if (statusFilter === 'PUBLISHED' && !a.published) return false;
      if (statusFilter === 'DRAFT' && a.published) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const matchTitle = a.title?.toLowerCase().includes(q);
        const matchBody = a.body?.toLowerCase().includes(q);
        const matchDept = a.departmentsLabel?.toLowerCase().includes(q);
        if (!matchTitle && !matchBody && !matchDept) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      if (sortBy === 'oldest') return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
      if (sortBy === 'reads_desc') return (b.readsCount || 0) - (a.readsCount || 0);
      if (sortBy === 'title') return (a.title || '').localeCompare(b.title || '');
      return 0;
    });

  const columns = [
    {
      key: 'title',
      label: 'Announcement',
      render: (r) => (
        <div>
          <strong>{r.title}</strong>
          {r.attachmentFileId && <AnnouncementAttachment announcement={r} compact />}
        </div>
      )
    },
    {
      key: 'audienceLabel',
      label: 'Audience',
      render: (r) => <Badge value={r.audienceLabel} />
    },
    {
      key: 'departmentsLabel',
      label: 'Departments',
      render: (r) => (
        <span style={{ fontSize: 12.5, color: '#334155' }}>{r.departmentsLabel}</span>
      )
    },
    {
      key: 'createdAt',
      label: 'Created',
      render: (r) => <DateFmt value={r.createdAt} />
    },
    {
      key: 'published',
      label: 'Status',
      render: (r) => <Badge value={r.published ? 'Published' : 'Draft'} />
    },
    {
      key: 'readsCount',
      label: 'Reads'
    },
    {
      key: 'id',
      label: 'Actions',
      render: (r) => (
        <div className="mini-actions">
          <button className="mini-btn" onClick={() => setViewing(r)}>
            View
          </button>
          <button className="mini-btn" onClick={() => setModal(r)}>
            Edit
          </button>
          <button
            className="mini-btn danger"
            onClick={async () => {
              if (confirm(`Permanently delete announcement "${r.title}"?`)) {
                await execute(() => api.delete(`/admin/announcements/${r.id}`));
                reload();
              }
            }}
          >
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <>
      <PageHeading
        eyebrow="Placement communication"
        title="Placement Admin Announcements"
        description="Broadcast announcements with PDF or image attachments directly to Students, Coordinators, Both, or specific Departments."
        action={
          <Button icon={PlusCircle} onClick={() => setModal({})}>
            New Announcement
          </Button>
        }
      />

      <Notice message={message} />
      <Notice message={error} type="error" />

      {/* Advanced Filter Toolbar */}
      <div className="filter-panel">
        <div className="filter-pill-row">
          {[
            { id: 'ALL', label: 'All Announcements' },
            { id: 'BOTH', label: 'Campus-Wide (Both)' },
            { id: 'STUDENTS', label: 'Students Only' },
            { id: 'COORDINATORS', label: 'Coordinators Only' },
            { id: 'WITH_ATTACHMENT', label: 'Attachments' },
            { id: 'PUBLISHED', label: 'Published' },
            { id: 'DRAFT', label: 'Drafts' }
          ].map((tab) => (
            <button
              key={tab.id}
              className={`filter-pill ${announcementTab === tab.id ? 'active' : ''}`}
              onClick={() => setAnnouncementTab(tab.id)}
            >
              <span>{tab.label}</span>
              <span className="pill-count">{tabCounts[tab.id] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="filter-inputs-grid">
          <div className="filter-search-wrap">
            <Search size={15} className="search-icon" />
            <input
              type="text"
              placeholder="Search circular title, text, or target department..."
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
            value={audienceFilter}
            onChange={(e) => setAudienceFilter(e.target.value)}
          >
            <option value="ALL">All Audiences</option>
            <option value="BOTH">Students & Coordinators</option>
            <option value="STUDENTS">Students Only</option>
            <option value="COORDINATORS">Coordinators Only</option>
          </select>

          <select
            className="filter-dropdown"
            value={scopeFilter}
            onChange={(e) => setScopeFilter(e.target.value)}
          >
            <option value="ALL">All Scopes</option>
            <option value="CAMPUS">Campus-Wide (All Depts)</option>
            <option value="TARGETED">Department-Specific</option>
          </select>

          <select
            className="filter-dropdown"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="PUBLISHED">Published Only</option>
            <option value="DRAFT">Drafts Only</option>
          </select>

          <select
            className="filter-dropdown"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="newest">Sort: Created Date (Newest)</option>
            <option value="oldest">Sort: Created Date (Oldest)</option>
            <option value="reads_desc">Sort: Highest Reads</option>
            <option value="title">Sort: Title (A–Z)</option>
          </select>

          {isFiltered && (
            <button className="filter-reset-action" onClick={resetFilters}>
              <RotateCcw size={13} /> Reset Filters
            </button>
          )}
        </div>

        <div className="filter-meta-bar">
          <span>
            Showing <strong>{filteredAnnouncements.length}</strong> of <strong>{announcementsList.length}</strong> announcements
            {isFiltered && ' (filtered)'}
          </span>
          {isFiltered && <span style={{ color: '#0e7043' }}>✓ Filters Active</span>}
        </div>
      </div>

      {loading ? (
        <Loading />
      ) : filteredAnnouncements.length === 0 ? (
        <Card>
          <div className="filter-empty-state">
            <SlidersHorizontal size={34} style={{ color: '#94a3b8' }} />
            <strong>No matching announcements found</strong>
            <span>No placement circulars match your current search and filter combination.</span>
            {isFiltered && (
              <div style={{ marginTop: 8 }}>
                <Button variant="outline" icon={RotateCcw} onClick={resetFilters}>
                  Clear All Filters
                </Button>
              </div>
            )}
          </div>
        </Card>
      ) : (
        <Card>
          <DataTable rows={filteredAnnouncements} columns={columns} />
        </Card>
      )}

      {modal && (
        <Modal
          title={modal.id ? 'Edit Announcement' : 'Create Announcement'}
          onClose={() => setModal(null)}
        >
          <AdminAnnouncementForm
            initial={modal}
            departments={departments || []}
            onClose={(ok) => {
              setModal(null);
              if (ok) reload();
            }}
          />
        </Modal>
      )}

      {viewing && (
        <Modal title={viewing.title} onClose={() => setViewing(null)}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
            <Badge value={viewing.audienceLabel} />
            <Badge value={viewing.published ? 'Published' : 'Draft'} />
            <span
              style={{
                fontSize: 12,
                padding: '4px 10px',
                borderRadius: 999,
                background: '#eef2f6',
                color: '#334155',
                fontWeight: 600
              }}
            >
              {viewing.departmentsLabel}
            </span>
          </div>
          <p style={{ fontSize: 13.5, lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>
            {viewing.body}
          </p>
          <AnnouncementAttachment announcement={viewing} />
          <div style={{ marginTop: 14, fontSize: 12, color: '#64748b' }}>
            Posted on <DateFmt value={viewing.createdAt} /> · {viewing.readsCount} read(s)
          </div>
        </Modal>
      )}
    </>
  );
}

/**
 * -----------------------------------------------------------------------------
 * 8. AdminStudents
 * -----------------------------------------------------------------------------
 * University-wide student directory and career profiles for Placement Administrators.
 * Displays candidate core information (Name, Reg No, Email, Department, Phone)
 * with deep multi-criteria filtering and executive resume viewer.
 */
export function AdminStudents() {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'ALL';
  const { data, loading, reload } = useLoad('/admin/students');
  const { data: departments } = useLoad('/admin/departments');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const { execute, error, message } = useAction();

  // Filters State
  const [search, setSearch] = useState('');
  const [statusTab, setStatusTab] = useState(initialTab);
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [progFilter, setProgFilter] = useState('ALL');
  const [yearFilter, setYearFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('regNo_asc');

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam) setStatusTab(tabParam);
  }, [searchParams]);

  useEffect(() => {
    setSelectedIds([]);
  }, [statusTab, deptFilter, progFilter, yearFilter, statusFilter, search]);

  const studentsList = data || [];

  const getProfileCompletion = (s) => {
    if (typeof s?.profileCompletion === 'number') return s.profileCompletion;
    const done = [
      s?.about,
      s?.phone,
      s?.gender,
      s?.photoFileId,
      s?.education?.length || 0,
      s?.skills?.length || 0,
      s?.projects?.length || 0,
      s?.internships?.length || 0,
      s?.certificates?.length || 0,
      s?.resumes?.length || 0
    ].filter(Boolean).length;
    return Math.round((done / 10) * 100);
  };

  // Derived options for dropdowns
  const deptList = departments || [];
  const selectedDeptObj = deptList.find((d) => d.id === deptFilter);
  const progOptions = selectedDeptObj
    ? selectedDeptObj.programmes || []
    : deptList.flatMap((d) => d.programmes || []);

  const batches = Array.from(
    new Set(studentsList.map((s) => s.passingYear).filter(Boolean))
  ).sort((a, b) => b - a);

  // Tab counts
  const tabCounts = {
    ALL: studentsList.length,
    ACTIVE: studentsList.filter((s) => s.user?.status === 'ACTIVE').length,
    WITH_RESUME: studentsList.filter((s) => (s.resumes?.length || 0) > 0).length,
    WITH_PORTFOLIO: studentsList.filter(
      (s) =>
        (s.education?.length || 0) > 0 ||
        (s.skills?.length || 0) > 0 ||
        (s.projects?.length || 0) > 0
    ).length,
    APPLIED: studentsList.filter((s) => (s._count?.applications || 0) > 0).length,
    ZERO_BACKLOGS: studentsList.filter(
      (s) => (s.backlogs || []).filter((b) => b.status === 'ACTIVE').length === 0
    ).length,
    WITH_BACKLOGS: studentsList.filter(
      (s) => (s.backlogs || []).filter((b) => b.status === 'ACTIVE').length > 0
    ).length,
    DISABLED: studentsList.filter((s) => s.user?.status === 'DISABLED').length
  };

  const isFiltered =
    search.trim() !== '' ||
    statusTab !== 'ALL' ||
    deptFilter !== 'ALL' ||
    progFilter !== 'ALL' ||
    yearFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    sortBy !== 'regNo_asc';

  function resetFilters() {
    setSearch('');
    setStatusTab('ALL');
    setDeptFilter('ALL');
    setProgFilter('ALL');
    setYearFilter('ALL');
    setStatusFilter('ALL');
    setSortBy('regNo_asc');
  }

  const filteredStudents = studentsList
    .filter((s) => {
      // Tab pill filter
      if (statusTab === 'ACTIVE' && s.user?.status !== 'ACTIVE') return false;
      if (statusTab === 'WITH_RESUME' && (s.resumes?.length || 0) === 0) return false;
      if (
        statusTab === 'WITH_PORTFOLIO' &&
        (s.education?.length || 0) === 0 &&
        (s.skills?.length || 0) === 0 &&
        (s.projects?.length || 0) === 0
      )
        return false;
      if (statusTab === 'APPLIED' && (s._count?.applications || 0) === 0) return false;
      if (
        statusTab === 'ZERO_BACKLOGS' &&
        (s.backlogs || []).filter((b) => b.status === 'ACTIVE').length > 0
      )
        return false;
      if (
        statusTab === 'WITH_BACKLOGS' &&
        (s.backlogs || []).filter((b) => b.status === 'ACTIVE').length === 0
      )
        return false;
      if (statusTab === 'DISABLED' && s.user?.status !== 'DISABLED') return false;

      // Dropdown filters
      if (deptFilter !== 'ALL' && s.departmentId !== deptFilter) return false;
      if (progFilter !== 'ALL' && s.programmeId !== progFilter) return false;
      if (yearFilter !== 'ALL' && String(s.passingYear) !== String(yearFilter)) return false;
      if (statusFilter !== 'ALL' && s.user?.status !== statusFilter) return false;

      // Search matching Name, Reg No, Email, Phone, Dept, Programme
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchName = s.user?.fullName?.toLowerCase().includes(q);
        const matchReg = s.registrationNo?.toLowerCase().includes(q);
        const matchEmail = s.user?.email?.toLowerCase().includes(q);
        const matchPhone = s.phone?.toLowerCase().includes(q);
        const matchDept = s.department?.name?.toLowerCase().includes(q);
        const matchProg = s.programme?.name?.toLowerCase().includes(q);
        if (!matchName && !matchReg && !matchEmail && !matchPhone && !matchDept && !matchProg)
          return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'regNo_asc') return (a.registrationNo || '').localeCompare(b.registrationNo || '');
      if (sortBy === 'regNo_desc') return (b.registrationNo || '').localeCompare(a.registrationNo || '');
      if (sortBy === 'name_asc') return (a.user?.fullName || '').localeCompare(b.user?.fullName || '');
      if (sortBy === 'dept') return (a.department?.name || '').localeCompare(b.department?.name || '');
      if (sortBy === 'batch_desc') return (b.passingYear || 0) - (a.passingYear || 0);
      if (sortBy === 'apps_desc') return (b._count?.applications || 0) - (a._count?.applications || 0);
      if (sortBy === 'completion_desc') return getProfileCompletion(b) - getProfileCompletion(a);
      if (sortBy === 'completion_asc') return getProfileCompletion(a) - getProfileCompletion(b);
      return 0;
    });

  const isAllSelected =
    filteredStudents.length > 0 &&
    filteredStudents.every((s) => selectedIds.includes(s.id));
  const isSomeSelected =
    selectedIds.length > 0 && !isAllSelected;

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredStudents.map((s) => s.id));
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const buildBatchPrintTitle = (count) => {
    const deptName = deptFilter !== 'ALL' ? (selectedDeptObj?.name || 'Department') : null;
    const yearLabel = yearFilter !== 'ALL' ? `Passing Year ${yearFilter}` : null;
    const parts = ['Periyar University - Student Resumes'];
    if (deptName) parts.push(deptName);
    if (yearLabel) parts.push(yearLabel);
    parts.push(`(${count} Candidates)`);
    return parts.join(' · ');
  };

  const handlePrintSelected = () => {
    const targets = filteredStudents.filter((s) => selectedIds.includes(s.id));
    if (targets.length === 0) return;
    downloadResumePdf(targets, buildBatchPrintTitle(targets.length));
  };

  const handlePrintFiltered = () => {
    if (filteredStudents.length === 0) return;
    downloadResumePdf(filteredStudents, buildBatchPrintTitle(filteredStudents.length));
  };

  const columns = [
    {
      key: 'select',
      label: (
        <input
          type="checkbox"
          checked={isAllSelected}
          ref={(el) => {
            if (el) el.indeterminate = isSomeSelected;
          }}
          onChange={toggleSelectAll}
          title={isAllSelected ? 'Deselect All' : 'Select All Filtered'}
          style={{ cursor: 'pointer', width: 16, height: 16 }}
        />
      ),
      render: (r) => (
        <input
          type="checkbox"
          checked={selectedIds.includes(r.id)}
          onChange={() => toggleSelectOne(r.id)}
          onClick={(e) => e.stopPropagation()}
          style={{ cursor: 'pointer', width: 16, height: 16 }}
        />
      )
    },
    {
      key: 'registrationNo',
      label: 'Reg. No.',
      render: (r) => <strong>{r.registrationNo}</strong>
    },
    {
      key: 'name',
      label: 'Candidate Name',
      render: (r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {r.photoFileId ? (
            <img
              src={fileUrl(r.photoFileId)}
              alt={r.user?.fullName}
              crossOrigin="anonymous"
              style={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                objectFit: 'cover',
                border: '1.5px solid #d1d5db',
                flexShrink: 0
              }}
            />
          ) : (
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                background: '#e2e8f0',
                color: '#475569',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 12,
                fontWeight: 700,
                flexShrink: 0
              }}
            >
              {(r.user?.fullName || 'S').slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <div style={{ fontWeight: 600, color: '#0f233a' }}>{r.user?.fullName}</div>
            <div style={{ fontSize: 11.5, color: '#64748b' }}>{r.user?.email}</div>
          </div>
        </div>
      )
    },
    {
      key: 'department',
      label: 'Department',
      render: (r) => (
        <div>
          <div style={{ fontSize: 13, fontWeight: 500, color: '#1e293b' }}>
            {r.department?.name || '—'}
          </div>
          <div style={{ fontSize: 11.5, color: '#64748b' }}>{r.programme?.name || '—'}</div>
        </div>
      )
    },
    {
      key: 'phone',
      label: 'Phone Number',
      render: (r) => (
        <span style={{ fontSize: 13, color: r.phone ? '#0f233a' : '#94a3b8' }}>
          {r.phone || '—'}
        </span>
      )
    },
    {
      key: 'gender',
      label: 'Gender',
      render: (r) => (
        <span style={{ fontSize: 13, color: r.gender ? '#0f233a' : '#94a3b8', fontWeight: r.gender ? 600 : 400 }}>
          {r.gender || '—'}
        </span>
      )
    },
    {
      key: 'passingYear',
      label: 'Passing-Out Year',
      render: (r) => (
        <span
          style={{
            fontSize: 12,
            padding: '3px 8px',
            borderRadius: 6,
            background: '#f1f5f9',
            color: '#334155',
            fontWeight: 600
          }}
        >
          {r.passingYear || '—'}
        </span>
      )
    },
    {
      key: 'backlogs',
      label: 'Backlogs',
      render: (r) => {
        const active = (r.backlogs || []).filter((b) => b.status === 'ACTIVE').length;
        return (
          <span
            style={{
              fontSize: 11.5,
              padding: '2px 8px',
              borderRadius: 999,
              fontWeight: 700,
              background: active > 0 ? '#fef2f2' : '#ecfdf5',
              color: active > 0 ? '#b91c1c' : '#065f46',
              border: `1px solid ${active > 0 ? '#fecaca' : '#a7f3d0'}`
            }}
          >
            {active > 0 ? `${active} Active` : '0 (Clear)'}
          </span>
        );
      }
    },
    {
      key: 'profileCompletion',
      label: 'Profile Completion',
      searchValue: (r) => `${getProfileCompletion(r)}%`,
      render: (r) => {
        const pct = getProfileCompletion(r);
        const color =
          pct >= 80 ? '#059669' : pct >= 50 ? '#0e7490' : pct >= 30 ? '#d97706' : '#dc2626';
        const trackBg =
          pct >= 80 ? '#d1fae5' : pct >= 50 ? '#cffafe' : pct >= 30 ? '#fef3c7' : '#fee2e2';
        return (
          <div style={{ minWidth: 108 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: 12,
                fontWeight: 700,
                color,
                marginBottom: 4
              }}
            >
              <span>{pct}%</span>
            </div>
            <div
              style={{
                width: '100%',
                height: 7,
                borderRadius: 999,
                background: trackBg,
                overflow: 'hidden'
              }}
            >
              <div
                style={{
                  width: `${pct}%`,
                  height: '100%',
                  borderRadius: 999,
                  background: color,
                  transition: 'width 0.25s ease'
                }}
              />
            </div>
          </div>
        );
      }
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <Badge value={r.user?.status || 'ACTIVE'} />
    },
    {
      key: 'id',
      label: 'Actions',
      render: (r) => (
        <div className="mini-actions">
          <button
            className="mini-btn primary"
            style={{ fontWeight: 600 }}
            onClick={() => setSelectedStudent(r)}
          >
            View Full Details
          </button>
          <button
            className="mini-btn danger"
            onClick={async () => {
              if (
                confirm(
                  `Are you sure you want to permanently delete student "${r.user?.fullName}" (${r.registrationNo})? All application records, resume files, and account access will be removed.`
                )
              ) {
                const res = await execute(() => api.delete(`/admin/students/${r.id}`));
                if (res) reload();
              }
            }}
          >
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <>
      <PageHeading
        eyebrow="Student governance"
        title="Students Directory"
        description="Comprehensive university-wide student profiles with academic history, resumes, contact information, and placement activity."
        action={
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <Button
              icon={Printer}
              onClick={selectedIds.length > 0 ? handlePrintSelected : handlePrintFiltered}
              disabled={filteredStudents.length === 0}
              title="Print / Save all filtered or selected candidate resumes in a single combined A4 PDF"
            >
              {selectedIds.length > 0
                ? `Print Selected Resumes (${selectedIds.length})`
                : `Print All Filtered Resumes (${filteredStudents.length})`}
            </Button>
            <ExportButton
              onClick={() =>
                download(
                  `/admin/students/export?departmentId=${deptFilter}&programmeId=${progFilter}&passingYear=${yearFilter}`,
                  'periyar_university_students.xlsx'
                )
              }
            />
          </div>
        }
      />

      <Notice message={message} />
      <Notice message={error} type="error" />

      {/* Advanced Filter Toolbar */}
      <div className="filter-panel">
        <div className="filter-pill-row">
          {[
            { id: 'ALL', label: 'All Students' },
            { id: 'ACTIVE', label: 'Active Only' },
            { id: 'WITH_RESUME', label: 'Uploaded Resume' },
            { id: 'WITH_PORTFOLIO', label: 'Complete Portfolio' },
            { id: 'APPLIED', label: 'Applied for Jobs' },
            { id: 'ZERO_BACKLOGS', label: 'Zero Backlogs' },
            { id: 'WITH_BACKLOGS', label: 'Has Active Backlogs' },
            { id: 'DISABLED', label: 'Disabled' }
          ].map((t) => (
            <button
              key={t.id}
              className={`filter-pill ${statusTab === t.id ? 'active' : ''}`}
              onClick={() => setStatusTab(t.id)}
            >
              <span>{t.label}</span>
              <span className="pill-count">{tabCounts[t.id] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="filter-inputs-grid">
          <div className="filter-search-wrap">
            <Search size={15} className="search-icon" />
            <input
              type="text"
              placeholder="Search by student name, reg no, email, phone, department..."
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
            onChange={(e) => {
              setDeptFilter(e.target.value);
              setProgFilter('ALL');
            }}
          >
            <option value="ALL">All Departments ({deptList.length})</option>
            {deptList.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} {d.code ? `(${d.code})` : ''}
              </option>
            ))}
          </select>

          <select
            className="filter-dropdown"
            value={progFilter}
            onChange={(e) => setProgFilter(e.target.value)}
            disabled={progOptions.length === 0}
          >
            <option value="ALL">All Programmes</option>
            {progOptions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} {p.level ? `(${p.level})` : ''}
              </option>
            ))}
          </select>

          <select
            className="filter-dropdown"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
          >
            <option value="ALL">All Passing-Out Years</option>
            {batches.map((y) => (
              <option key={y} value={y}>
                Passing-Out Year: {y}
              </option>
            ))}
          </select>

          <select
            className="filter-dropdown"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Account Statuses</option>
            <option value="ACTIVE">Active Accounts</option>
            <option value="DISABLED">Disabled Accounts</option>
          </select>

          <select
            className="filter-dropdown"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="regNo_asc">Sort: Reg. No. (Ascending)</option>
            <option value="regNo_desc">Sort: Reg. No. (Descending)</option>
            <option value="name_asc">Sort: Student Name (A–Z)</option>
            <option value="dept">Sort: Department (A–Z)</option>
            <option value="batch_desc">Sort: Passing-Out Year (Newest)</option>
            <option value="apps_desc">Sort: Most Applications</option>
            <option value="completion_desc">Sort: Profile Completion (Highest)</option>
            <option value="completion_asc">Sort: Profile Completion (Lowest)</option>
          </select>

          {isFiltered && (
            <button className="filter-reset-action" onClick={resetFilters}>
              <RotateCcw size={13} /> Reset Filters
            </button>
          )}
        </div>

        <div
          className="filter-meta-bar"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span>
              Showing <strong>{filteredStudents.length}</strong> of <strong>{studentsList.length}</strong> registered students
              {isFiltered && ' (filtered)'}
            </span>
            {isFiltered && <span style={{ color: '#0e7043' }}>✓ Filters Active</span>}
          </div>
          {filteredStudents.length > 0 && (
            <button
              type="button"
              className="mini-btn"
              onClick={handlePrintFiltered}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontWeight: 600,
                color: '#0e7490'
              }}
              title="Print all currently filtered student resumes into one combined PDF"
            >
              <Printer size={13} /> Print All Filtered Resumes ({filteredStudents.length})
            </button>
          )}
        </div>
      </div>

      {/* Floating Selected Students Batch Bar */}
      {selectedIds.length > 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 16px',
            background: '#f0fdfa',
            border: '1.5px solid #99f6e4',
            borderRadius: 8,
            marginBottom: 12,
            color: '#0f766e',
            fontSize: 13.5
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span>
              <strong>{selectedIds.length}</strong> {selectedIds.length === 1 ? 'student' : 'students'} selected
            </span>
            <button
              type="button"
              className="mini-btn"
              onClick={() => setSelectedIds([])}
              style={{ fontSize: 12, padding: '3px 8px' }}
            >
              Clear Selection
            </button>
          </div>
          <Button
            icon={Printer}
            onClick={handlePrintSelected}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            Print Selected Resumes ({selectedIds.length}) (A4 PDF)
          </Button>
        </div>
      )}

      {loading ? (
        <Loading />
      ) : filteredStudents.length === 0 ? (
        <Card>
          <div className="filter-empty-state">
            <SlidersHorizontal size={34} style={{ color: '#94a3b8' }} />
            <strong>No matching students found</strong>
            <span>No student records match your search keyword and filter selection.</span>
            {isFiltered && (
              <div style={{ marginTop: 8 }}>
                <Button variant="outline" icon={RotateCcw} onClick={resetFilters}>
                  Clear All Filters
                </Button>
              </div>
            )}
          </div>
        </Card>
      ) : (
        <Card>
          <DataTable rows={filteredStudents} columns={columns} />
        </Card>
      )}

      {/* Full Details Resume Profile Modal */}
      {selectedStudent && (
        <StudentResumeModal
          student={selectedStudent}
          onClose={() => setSelectedStudent(null)}
          extraActions={
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, color: '#334155' }}>
                <span>Gender:</span>
                <select
                  className="filter-dropdown"
                  style={{ height: 32, padding: '0 8px', fontSize: 12.5 }}
                  value={selectedStudent.gender || ''}
                  onChange={async (e) => {
                    const nextVal = e.target.value;
                    const res = await execute(() =>
                      api.patch(`/admin/students/${selectedStudent.id}`, { gender: nextVal })
                    );
                    if (res) {
                      setSelectedStudent((prev) =>
                        prev ? { ...prev, gender: res.data?.gender ?? (nextVal || null) } : null
                      );
                      reload();
                    }
                  }}
                >
                  <option value="">Not set</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </label>
              <button
                className="mini-btn"
                onClick={async () => {
                  if (
                    confirm(
                      `Reset password for ${selectedStudent.user?.fullName} to their registration number "${selectedStudent.registrationNo}"?`
                    )
                  ) {
                    const res = await execute(() =>
                      api.post(`/admin/students/${selectedStudent.id}/reset-password`)
                    );
                    if (res) reload();
                  }
                }}
              >
                Reset Password
              </button>
              <button
                className="mini-btn danger"
                onClick={async () => {
                  if (
                    confirm(
                      `Permanently delete student ${selectedStudent.user?.fullName} (${selectedStudent.registrationNo})?`
                    )
                  ) {
                    const res = await execute(() =>
                      api.delete(`/admin/students/${selectedStudent.id}`)
                    );
                    setSelectedStudent(null);
                    if (res) reload();
                  }
                }}
              >
                Delete Student
              </button>
            </div>
          }
        />
      )}
    </>
  );
}


/**
 * -----------------------------------------------------------------------------
 * 9. AdminAffiliatedColleges
 * -----------------------------------------------------------------------------
 * Create/manage Affiliated College logins and monitor submitted student counts.
 */
export function AdminAffiliatedColleges() {
  const { data, loading, error: loadError, reload } = useLoad('/admin/affiliated-colleges');

  const [collegeModal, setCollegeModal] = useState(null);
  const [resetModal, setResetModal] = useState(null);
  const [search, setSearch] = useState('');
  const [statusTab, setStatusTab] = useState('ALL');

  const { execute, message, setMessage, error } = useAction();

  const colleges = data?.items || [];
  const stats = data?.stats || {
    totalColleges: colleges.length,
    reportingColleges: 0,
    totalStudents: 0,
    totalPlaced: 0
  };

  const tabCounts = {
    ALL: colleges.length,
    ACTIVE: colleges.filter((c) => (c.user?.status || 'ACTIVE') === 'ACTIVE').length,
    DISABLED: colleges.filter((c) => c.user?.status === 'DISABLED').length
  };

  const filteredColleges = colleges.filter((c) => {
    const status = c.user?.status || 'ACTIVE';
    if (statusTab !== 'ALL' && status !== statusTab) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [c.name, c.user?.email].filter(Boolean).some((v) => v.toLowerCase().includes(q));
  });

  const isFiltered = search.trim() !== '' || statusTab !== 'ALL';

  async function handleDeleteCollege(college) {
    const emailLabel = college.email || college.user?.email || '';
    const ok = confirm(
      `Permanently delete affiliated college "${college.name}"${emailLabel ? ` (${emailLabel})` : ''} and its login account?`
    );
    if (!ok) return false;

    const res = await execute(() => api.delete(`/admin/affiliated-colleges/${college.id}`));
    if (res) {
      reload();
      return true;
    }
    return false;
  }

  const overallRate =
    stats.totalStudents > 0
      ? `${((stats.totalPlaced / stats.totalStudents) * 100).toFixed(1)}%`
      : '0%';

  const statItems = [
    {
      value: stats.totalColleges ?? 0,
      label: 'Affiliated Colleges',
      icon: 'colleges',
      note: `${stats.reportingColleges ?? 0} reporting counts`
    },
    {
      value: stats.totalStudents ?? 0,
      label: 'Total No. of Students',
      icon: 'students',
      note: 'Across all affiliated colleges'
    },
    {
      value: stats.totalPlaced ?? 0,
      label: 'No. of Students Placed',
      icon: 'approvals',
      note: `${overallRate} overall placement rate`
    }
  ];

  const createFields = [
    {
      name: 'name',
      label: 'College Name',
      required: true,
      placeholder: 'Affiliated college full name'
    },
    {
      name: 'email',
      label: 'College Mail',
      type: 'email',
      required: true,
      placeholder: 'placement@college.edu.in'
    },
    {
      name: 'password',
      label: 'Initial Password',
      type: 'password',
      required: true,
      placeholder: 'Minimum 6 characters'
    }
  ];

  const editFields = [
    { name: 'name', label: 'College Name', required: true },
    { name: 'email', label: 'College Mail', type: 'email', required: true },
    { name: 'status', label: 'Account Status', type: 'select', options: yesNo }
  ];

  const chartData = colleges
    .filter((c) => (c.totalStudents || 0) > 0 || (c.placedStudents || 0) > 0)
    .slice(0, 10)
    .map((c) => ({
      name: c.name.length > 22 ? `${c.name.slice(0, 20)}…` : c.name,
      totalStudents: c.totalStudents || 0,
      placedStudents: c.placedStudents || 0
    }));

  const columns = [
    {
      key: 'name',
      label: 'College Name',
      render: (c) => <div style={{ fontWeight: 600, color: '#0f172a' }}>{c.name}</div>
    },
    {
      key: 'email',
      label: 'College Mail',
      render: (c) => (
        <div>
          <div>{c.user?.email || '—'}</div>
          {c.user?.mustChangePassword && (
            <span style={{ fontSize: 11.5, color: '#b45309', fontWeight: 600 }}>
              Pending 1st-login password change
            </span>
          )}
        </div>
      )
    },
    {
      key: 'totalStudents',
      label: 'Total No. of Students',
      render: (c) => (
        <span style={{ fontWeight: 700, color: '#102a43' }}>{c.totalStudents ?? 0}</span>
      )
    },
    {
      key: 'placedStudents',
      label: 'No. of Students Placed',
      render: (c) => {
        const total = c.totalStudents ?? 0;
        const placed = c.placedStudents ?? 0;
        const pct = total > 0 ? ((placed / total) * 100).toFixed(1) : '0';
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontWeight: 700, color: '#0f766e' }}>{placed}</span>
            {total > 0 && (
              <span
                style={{
                  fontSize: 11.5,
                  padding: '2px 7px',
                  borderRadius: 999,
                  background: '#ecfdf5',
                  color: '#065f46',
                  fontWeight: 600
                }}
              >
                {pct}%
              </span>
            )}
          </div>
        );
      }
    },
    {
      key: 'updatedAt',
      label: 'Last Updated',
      render: (c) => <DateFmt value={c.updatedAt} />
    },
    {
      key: 'status',
      label: 'Status',
      render: (c) => <Badge value={c.user?.status || 'ACTIVE'} />
    },
    {
      key: 'id',
      label: 'Actions',
      render: (c) => (
        <div className="mini-actions">
          <button
            className="mini-btn primary"
            onClick={() =>
              setCollegeModal({
                id: c.id,
                name: c.name,
                email: c.user?.email || '',
                status: c.user?.status || 'ACTIVE'
              })
            }
          >
            Edit
          </button>
          <button
            className="mini-btn"
            title="Assign new temporary initial password"
            onClick={() => setResetModal(c)}
          >
            <KeyRound size={13} /> Reset
          </button>
          <button
            className="mini-btn danger"
            title="Permanently delete this affiliated college and its login"
            onClick={() => handleDeleteCollege(c)}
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
        eyebrow="Affiliated Institutions Network"
        title="Affiliated Colleges Monitoring"
        description="Provision college login credentials and monitor Total No. of Students and No. of Students Placed across affiliated colleges."
        action={
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <ExportButton
              onClick={() =>
                download('/admin/affiliated-colleges/export', 'affiliated_colleges_counts.xlsx')
              }
            />
            <Button icon={PlusCircle} onClick={() => setCollegeModal({})}>
              Create College Login
            </Button>
          </div>
        }
      />

      <Notice message={message} />
      <Notice message={error || loadError} type="error" />

      <StatGrid items={statItems} />

      {chartData.length > 0 && (
        <Card title="College-wise Total Students vs Placed Students" style={{ marginTop: 20 }}>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar
                  dataKey="totalStudents"
                  name="Total No. of Students"
                  fill="#132b4b"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="placedStudents"
                  name="No. of Students Placed"
                  fill="#0f766e"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      <div className="filter-panel" style={{ marginTop: 20 }}>
        <div className="filter-pill-row">
          {[
            { id: 'ALL', label: 'All Colleges' },
            { id: 'ACTIVE', label: 'Active' },
            { id: 'DISABLED', label: 'Disabled' }
          ].map((t) => (
            <button
              key={t.id}
              className={`filter-pill ${statusTab === t.id ? 'active' : ''}`}
              onClick={() => setStatusTab(t.id)}
            >
              <span>{t.label}</span>
              <span className="pill-count">{tabCounts[t.id] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="filter-inputs-grid">
          <div className="filter-search-wrap">
            <Search size={15} className="search-icon" />
            <input
              type="text"
              placeholder="Search by college name or college mail..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button className="filter-search-clear" onClick={() => setSearch('')}>
                <X size={14} />
              </button>
            )}
          </div>

          {isFiltered && (
            <button
              className="filter-reset-action"
              onClick={() => {
                setSearch('');
                setStatusTab('ALL');
              }}
            >
              <RotateCcw size={13} /> Reset
            </button>
          )}
        </div>

        <div className="filter-meta-bar">
          <span>
            Showing <strong>{filteredColleges.length}</strong> of <strong>{colleges.length}</strong>{' '}
            affiliated colleges
          </span>
        </div>
      </div>

      {loading ? (
        <Loading />
      ) : filteredColleges.length === 0 ? (
        <Card>
          <Empty
            icon={Building2}
            title={
              colleges.length === 0
                ? 'No affiliated colleges registered'
                : 'No matching colleges found'
            }
            text={
              colleges.length === 0
                ? 'Click "Create College Login" with College Name, College Mail, and Initial Password.'
                : 'Try adjusting your search or status filter.'
            }
          />
        </Card>
      ) : (
        <Card>
          <DataTable rows={filteredColleges} columns={columns} />
        </Card>
      )}

      {collegeModal && (
        <Modal
          title={collegeModal.id ? 'Edit Affiliated College' : 'Create Affiliated College Login'}
          onClose={() => setCollegeModal(null)}
        >
          <CrudForm
            title={
              collegeModal.id
                ? `Updating ${collegeModal.name}`
                : 'Enter College Name, College Mail & Initial Password'
            }
            fields={collegeModal.id ? editFields : createFields}
            initial={collegeModal}
            submitLabel={collegeModal.id ? 'Save Changes' : 'Create College Login'}
            onSave={(vals) =>
              collegeModal.id
                ? api.patch(`/admin/affiliated-colleges/${collegeModal.id}`, vals)
                : api.post('/admin/affiliated-colleges', vals)
            }
            onClose={(saved) => {
              const wasEdit = Boolean(collegeModal?.id);
              setCollegeModal(null);
              if (saved) {
                setMessage(wasEdit ? 'Affiliated college updated' : 'Affiliated college login created');
                reload();
              }
            }}
          />
          {collegeModal.id && (
            <div
              style={{
                marginTop: 20,
                paddingTop: 15,
                borderTop: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'flex-end'
              }}
            >
              <Button
                variant="danger"
                icon={Trash2}
                onClick={async () => {
                  const ok = await handleDeleteCollege(collegeModal);
                  if (ok) setCollegeModal(null);
                }}
              >
                Permanent Delete College
              </Button>
            </div>
          )}
        </Modal>
      )}

      {resetModal && (
        <Modal title="Reset Affiliated College Password" onClose={() => setResetModal(null)}>
          <CrudForm
            title={`Set temporary initial password for ${resetModal.name}`}
            fields={[
              {
                name: 'password',
                label: 'New Initial Password',
                type: 'password',
                required: true,
                placeholder: 'Minimum 6 characters'
              }
            ]}
            initial={{ password: '' }}
            submitLabel="Reset Password"
            onSave={(vals) =>
              api.post(`/admin/affiliated-colleges/${resetModal.id}/reset-password`, vals)
            }
            onClose={(saved) => {
              const targetName = resetModal?.name || 'college';
              setResetModal(null);
              if (saved) {
                setMessage(`Password reset for ${targetName}`);
                reload();
              }
            }}
          />
        </Modal>
      )}
    </>
  );
}

/**
 * -----------------------------------------------------------------------------
 * 10. AdminDriveAttend
 * -----------------------------------------------------------------------------
 * Lists all company placement drives and enables manual student attendance
 * entry by Registration Number lookup.
 */
export function AdminDriveAttend() {
  const { data: drivesData, loading, error: loadError, reload: reloadDrives } = useLoad('/admin/drives');
  const { execute, message, setMessage, error } = useAction();

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [driveSearch, setDriveSearch] = useState('');

  // Selected drive workspace state
  const [activeDriveId, setActiveDriveId] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Manual student registration lookup state
  const [regQuery, setRegQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [markingId, setMarkingId] = useState(null);
  const [attendedSearch, setAttendedSearch] = useState('');

  const regInputRef = useRef(null);

  async function loadDriveDetail(driveId) {
    setDetailLoading(true);
    try {
      const res = await api.get(`/admin/drives/${driveId}`);
      setDetailData(res.data);
    } catch (err) {
      await execute(() => Promise.reject(err));
    } finally {
      setDetailLoading(false);
    }
  }

  function openDrive(driveId) {
    setActiveDriveId(driveId);
    setRegQuery('');
    setSearchResults([]);
    setAttendedSearch('');
    loadDriveDetail(driveId);
  }

  useEffect(() => {
    if (!activeDriveId) return undefined;
    const q = regQuery.trim();
    if (!q) {
      setSearchResults([]);
      return undefined;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await api.get(
          `/admin/drives/${activeDriveId}/search-student?q=${encodeURIComponent(q)}`
        );
        if (!cancelled) setSearchResults(res.data || []);
      } catch {
        if (!cancelled) setSearchResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeDriveId, regQuery]);

  async function markAttend(student) {
    setMarkingId(student.id);
    const res = await execute(() =>
      api.post(`/admin/drives/${activeDriveId}/attend`, { studentId: student.id })
    );
    setMarkingId(null);
    if (res) {
      setRegQuery('');
      setSearchResults([]);
      await loadDriveDetail(activeDriveId);
      reloadDrives();
      setTimeout(() => regInputRef.current?.focus(), 50);
    }
  }

  async function handleSearchSubmit(e) {
    e.preventDefault();
    const q = regQuery.trim();
    if (!q || !activeDriveId) return;
    setSearching(true);
    try {
      const res = await api.get(
        `/admin/drives/${activeDriveId}/search-student?q=${encodeURIComponent(q)}`
      );
      const list = res.data || [];
      setSearchResults(list);
      const exactUnattended = list.find(
        (s) => s.registrationNo.toLowerCase() === q.toLowerCase() && !s.alreadyAttended
      );
      if (list.length === 1 && !list[0].alreadyAttended) {
        await markAttend(list[0]);
      } else if (exactUnattended) {
        await markAttend(exactUnattended);
      }
    } finally {
      setSearching(false);
    }
  }

  // ---------------- Detail Workspace View ----------------
  if (activeDriveId) {
    const drive = detailData?.drive;
    const attendances = detailData?.attendances || [];
    const filteredAttendances = attendances.filter((a) => {
      const q = attendedSearch.trim().toLowerCase();
      if (!q) return true;
      return [
        a.student?.registrationNo,
        a.student?.user?.fullName,
        a.student?.department?.name,
        a.student?.programme?.name,
        a.student?.user?.email
      ]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q));
    });

    return (
      <>
        <PageHeading
          eyebrow="Manual Drive Attendance"
          title={drive ? `${drive.company?.name || 'Company'} — ${drive.title}` : 'Drive Attendance'}
          description={
            drive
              ? `Job: ${drive.job?.title || '—'} • ${formatDateTime(drive.driveDate)} • ${drive.venue}`
              : 'Search students by Registration Number and mark them as Attended.'
          }
          action={
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Button
                variant="outline"
                icon={ArrowLeft}
                onClick={() => {
                  setActiveDriveId(null);
                  setDetailData(null);
                  setMessage('');
                }}
              >
                All Scheduled Drives
              </Button>
              {drive && (
                <ExportButton
                  onClick={() =>
                    download(
                      `/admin/drives/${activeDriveId}/attend/export`,
                      `${drive.company?.name || 'drive'}_attendance.xlsx`
                    )
                  }
                />
              )}
            </div>
          }
        />

        <Notice message={message} />
        <Notice message={error} type="error" />

        {detailLoading && !drive ? (
          <Loading />
        ) : (
          <>
            {drive && (
              <Card style={{ marginBottom: 20 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 14
                  }}
                >
                  <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: 13.5 }}>
                    <div>
                      <span className="muted">Target:</span>{' '}
                      <strong>{driveTargetLabel(drive.job)}</strong>
                    </div>
                    <div>
                      <span className="muted">Venue:</span> <strong>{drive.venue}</strong>
                    </div>
                    <div>
                      <span className="muted">Total Attended:</span>{' '}
                      <strong style={{ color: '#0f766e', fontSize: 15 }}>
                        {attendances.length} Students
                      </strong>
                    </div>
                  </div>
                  <DriveStatusBadge status={drive.status} />
                </div>
                {drive.notes && (
                  <p style={{ marginTop: 10, marginBottom: 0, fontSize: 13, color: '#475569' }}>
                    <strong>Instructions:</strong> {drive.notes}
                  </p>
                )}
              </Card>
            )}

            <Card title="Mark Student Attend by Registration Number" style={{ marginBottom: 20 }}>
              <form onSubmit={handleSearchSubmit}>
                <div className="filter-inputs-grid" style={{ marginBottom: 12 }}>
                  <div className="filter-search-wrap" style={{ flex: 1 }}>
                    <Search size={15} className="search-icon" />
                    <input
                      ref={regInputRef}
                      type="text"
                      autoFocus
                      placeholder="Type Student Registration No (e.g. PU24MCA001) or Name and press Enter / click Attend..."
                      value={regQuery}
                      onChange={(e) => setRegQuery(e.target.value)}
                    />
                    {regQuery && (
                      <button
                        type="button"
                        className="filter-search-clear"
                        onClick={() => {
                          setRegQuery('');
                          setSearchResults([]);
                        }}
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                  <Button type="submit" icon={Search} disabled={searching || !regQuery.trim()}>
                    {searching ? 'Searching...' : 'Find Student'}
                  </Button>
                </div>
              </form>

              {!regQuery.trim() ? (
                <div style={{ fontSize: 13, color: '#64748b' }}>
                  Enter a student&apos;s Registration Number above. If an exact registration number matches, pressing <strong>Enter</strong> immediately marks them as Attended.
                </div>
              ) : searching ? (
                <div style={{ fontSize: 13, color: '#475569', padding: '10px 0' }}>
                  Searching matching students...
                </div>
              ) : searchResults.length === 0 ? (
                <div
                  style={{
                    padding: 16,
                    borderRadius: 10,
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    color: '#991b1b',
                    fontSize: 13.5
                  }}
                >
                  No registered student found matching &ldquo;{regQuery.trim()}&rdquo;.
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 10 }}>
                  {searchResults.map((s) => (
                    <div
                      key={s.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 12,
                        padding: '12px 14px',
                        borderRadius: 12,
                        border: '1px solid #e2e8f0',
                        background: s.alreadyAttended ? '#f0fdf4' : '#ffffff'
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span
                            style={{
                              fontWeight: 700,
                              fontSize: 12.5,
                              padding: '2px 8px',
                              borderRadius: 6,
                              background: '#0f172a',
                              color: '#ffffff'
                            }}
                          >
                            {s.registrationNo}
                          </span>
                          <strong style={{ fontSize: 15, color: '#0f172a' }}>
                            {s.user?.fullName || '—'}
                          </strong>
                          <span
                            style={{
                              fontSize: 11.5,
                              padding: '2px 8px',
                              borderRadius: 999,
                              fontWeight: 600,
                              background: s.applied ? '#ecfdf5' : '#fffbeb',
                              color: s.applied ? '#065f46' : '#b45309',
                              border: `1px solid ${s.applied ? '#a7f3d0' : '#fde68a'}`
                            }}
                          >
                            {s.applied ? `Applied (${s.applicationStatus})` : 'Walk-in (Not Applied)'}
                          </span>
                          <span
                            style={{
                              fontSize: 11.5,
                              padding: '2px 8px',
                              borderRadius: 999,
                              fontWeight: 600,
                              background: s.eligible ? '#eff6ff' : '#f1f5f9',
                              color: s.eligible ? '#1d4ed8' : '#475569'
                            }}
                          >
                            {s.eligible ? 'Eligible' : 'Other Dept / Batch'}
                          </span>
                        </div>
                        <div style={{ fontSize: 12.5, color: '#475569', marginTop: 4 }}>
                          {s.department?.name || '—'} • {s.programme?.name || '—'} • Batch{' '}
                          {s.passingYear} • {s.user?.email || '—'}
                          {s.phone ? ` • ${s.phone}` : ''}
                        </div>
                      </div>

                      <div>
                        {s.alreadyAttended ? (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '6px 12px',
                              borderRadius: 999,
                              background: '#dcfce7',
                              color: '#166534',
                              fontWeight: 700,
                              fontSize: 12.5
                            }}
                          >
                            <CheckCircle2 size={15} /> Attended
                          </span>
                        ) : (
                          <Button
                            icon={UserCheck}
                            disabled={markingId === s.id || drive?.status === 'CANCELLED'}
                            onClick={() => markAttend(s)}
                          >
                            {markingId === s.id ? 'Marking...' : 'Attend'}
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card title={`Attended Students List (${attendances.length})`}>
              {attendances.length > 0 && (
                <div className="filter-inputs-grid" style={{ marginBottom: 14 }}>
                  <div className="filter-search-wrap">
                    <Search size={15} className="search-icon" />
                    <input
                      type="text"
                      placeholder="Filter attended students by Reg No, name, department..."
                      value={attendedSearch}
                      onChange={(e) => setAttendedSearch(e.target.value)}
                    />
                    {attendedSearch && (
                      <button
                        className="filter-search-clear"
                        onClick={() => setAttendedSearch('')}
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                </div>
              )}

              {filteredAttendances.length === 0 ? (
                <Empty
                  icon={UserCheck}
                  title={
                    attendances.length === 0
                      ? 'No students marked attended yet'
                      : 'No matching attended students'
                  }
                  text={
                    attendances.length === 0
                      ? 'Search a student registration number above and click "Attend" to add participants.'
                      : 'Clear your filter text to view all attended students.'
                  }
                />
              ) : (
                <DataTable
                  rows={filteredAttendances}
                  columns={[
                    {
                      key: 'regNo',
                      label: 'Reg. No',
                      render: (a) => (
                        <strong style={{ color: '#0f172a' }}>
                          {a.student?.registrationNo || '—'}
                        </strong>
                      )
                    },
                    {
                      key: 'student',
                      label: 'Student',
                      render: (a) => (
                        <div>
                          <div style={{ fontWeight: 600 }}>{a.student?.user?.fullName || '—'}</div>
                          <div style={{ fontSize: 12, color: '#64748b' }}>
                            {a.student?.user?.email || '—'}
                            {a.student?.phone ? ` • ${a.student.phone}` : ''}
                          </div>
                        </div>
                      )
                    },
                    {
                      key: 'department',
                      label: 'Dept & Programme',
                      render: (a) => (
                        <div>
                          <div style={{ fontWeight: 600 }}>
                            {a.student?.department?.name || '—'}
                          </div>
                          <div style={{ fontSize: 12, color: '#64748b' }}>
                            {a.student?.programme?.name || '—'} • Batch {a.student?.passingYear || '—'}
                          </div>
                        </div>
                      )
                    },
                    {
                      key: 'applied',
                      label: 'Job Application',
                      render: (a) => (
                        <span
                          style={{
                            fontSize: 11.5,
                            padding: '2px 8px',
                            borderRadius: 999,
                            fontWeight: 600,
                            background: a.applied ? '#ecfdf5' : '#fffbeb',
                            color: a.applied ? '#065f46' : '#b45309',
                            border: `1px solid ${a.applied ? '#a7f3d0' : '#fde68a'}`
                          }}
                        >
                          {a.applied ? `Applied (${a.applicationStatus})` : 'Walk-in (Not Applied)'}
                        </span>
                      )
                    },
                    {
                      key: 'attendedAt',
                      label: 'Marked At',
                      render: (a) => formatDateTime(a.attendedAt)
                    },
                    {
                      key: 'id',
                      label: 'Action',
                      render: (a) => (
                        <button
                          className="mini-btn danger"
                          onClick={async () => {
                            if (
                              confirm(
                                `Remove "${a.student?.user?.fullName || a.student?.registrationNo}" from attendance?`
                              )
                            ) {
                              const res = await execute(() =>
                                api.delete(`/admin/drives/${activeDriveId}/attend/${a.studentId}`)
                              );
                              if (res) {
                                await loadDriveDetail(activeDriveId);
                                reloadDrives();
                              }
                            }
                          }}
                        >
                          <Trash2 size={13} /> Remove
                        </button>
                      )
                    }
                  ]}
                />
              )}
            </Card>
          </>
        )}
      </>
    );
  }

  // ---------------- Drives List Master View ----------------
  const drives = drivesData || [];
  const tabCounts = {
    ALL: drives.length,
    SCHEDULED: drives.filter((d) => d.status === 'SCHEDULED').length,
    COMPLETED: drives.filter((d) => d.status === 'COMPLETED').length,
    CANCELLED: drives.filter((d) => d.status === 'CANCELLED').length
  };

  const filteredDrives = drives.filter((d) => {
    if (statusFilter !== 'ALL' && d.status !== statusFilter) return false;
    const q = driveSearch.trim().toLowerCase();
    if (!q) return true;
    return [d.company?.name, d.job?.title, d.title, d.venue]
      .filter(Boolean)
      .some((v) => v.toLowerCase().includes(q));
  });

  const totalAttendedAll = drives.reduce((s, d) => s + (d._count?.attendances || 0), 0);

  const statItems = [
    { value: drives.length, label: 'Total Drives', icon: 'attend', note: 'Scheduled by companies' },
    { value: tabCounts.SCHEDULED, label: 'Scheduled', icon: 'approvals', note: 'Active upcoming drives' },
    { value: tabCounts.COMPLETED, label: 'Completed', icon: 'jobs', note: 'Finished campus drives' },
    {
      value: totalAttendedAll,
      label: 'Total Attendances',
      icon: 'students',
      note: 'Marked across all drives'
    }
  ];

  return (
    <>
      <PageHeading
        eyebrow="Campus Drive Attendance"
        title="Drive Attend"
        description="Select a company-scheduled placement drive to search students by Registration Number and manually mark who attended."
      />

      <Notice message={message} />
      <Notice message={error || loadError} type="error" />

      <StatGrid items={statItems} />

      <div className="filter-panel" style={{ marginTop: 20 }}>
        <div className="filter-pill-row">
          {[
            { id: 'ALL', label: 'All Drives' },
            { id: 'SCHEDULED', label: 'Scheduled' },
            { id: 'COMPLETED', label: 'Completed' },
            { id: 'CANCELLED', label: 'Cancelled' }
          ].map((t) => (
            <button
              key={t.id}
              className={`filter-pill ${statusFilter === t.id ? 'active' : ''}`}
              onClick={() => setStatusFilter(t.id)}
            >
              <span>{t.label}</span>
              <span className="pill-count">{tabCounts[t.id] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="filter-inputs-grid">
          <div className="filter-search-wrap">
            <Search size={15} className="search-icon" />
            <input
              type="text"
              placeholder="Search by company, job role, drive title, or venue..."
              value={driveSearch}
              onChange={(e) => setDriveSearch(e.target.value)}
            />
            {driveSearch && (
              <button className="filter-search-clear" onClick={() => setDriveSearch('')}>
                <X size={14} />
              </button>
            )}
          </div>

          {(driveSearch || statusFilter !== 'ALL') && (
            <button
              className="filter-reset-action"
              onClick={() => {
                setDriveSearch('');
                setStatusFilter('ALL');
              }}
            >
              <RotateCcw size={13} /> Reset
            </button>
          )}
        </div>

        <div className="filter-meta-bar">
          <span>
            Showing <strong>{filteredDrives.length}</strong> of <strong>{drives.length}</strong>{' '}
            placement drives
          </span>
        </div>
      </div>

      {loading ? (
        <Loading />
      ) : filteredDrives.length === 0 ? (
        <Card>
          <Empty
            icon={Calendar}
            title={drives.length === 0 ? 'No placement drives scheduled yet' : 'No matching drives'}
            text={
              drives.length === 0
                ? 'When companies schedule a drive from Create Drive on their approved job postings, it appears here.'
                : 'Try clearing your search or status filter.'
            }
          />
        </Card>
      ) : (
        <Card>
          <DataTable
            rows={filteredDrives}
            onRowClick={(d) => openDrive(d.id)}
            columns={[
              {
                key: 'company',
                label: 'Company & Drive',
                render: (d) => (
                  <div>
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>
                      {d.company?.name || '—'}
                    </div>
                    <div style={{ fontSize: 13, color: '#334155', fontWeight: 500 }}>
                      {d.title}
                    </div>
                  </div>
                )
              },
              {
                key: 'job',
                label: 'Job Role & Eligible Depts',
                render: (d) => (
                  <div>
                    <div style={{ fontWeight: 600 }}>{d.job?.title || '—'}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                      {driveTargetLabel(d.job)}
                    </div>
                  </div>
                )
              },
              {
                key: 'driveDate',
                label: 'Date & Time',
                render: (d) => (
                  <span style={{ fontWeight: 600, color: '#102a43' }}>
                    {formatDateTime(d.driveDate)}
                  </span>
                )
              },
              { key: 'venue', label: 'Venue' },
              {
                key: 'status',
                label: 'Status',
                render: (d) => <DriveStatusBadge status={d.status} />
              },
              {
                key: 'attended',
                label: 'Attended',
                render: (d) => (
                  <span
                    style={{
                      fontWeight: 700,
                      fontSize: 12.5,
                      padding: '3px 9px',
                      borderRadius: 999,
                      background: '#f0fdf4',
                      color: '#065f46',
                      border: '1px solid #a7f3d0'
                    }}
                  >
                    {d._count?.attendances ?? 0} Students
                  </span>
                )
              },
              {
                key: 'id',
                label: 'Action',
                render: (d) => (
                  <button
                    className="mini-btn primary"
                    style={{ fontWeight: 600 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      openDrive(d.id);
                    }}
                  >
                    <UserCheck size={13} /> Open Attendance
                  </button>
                )
              }
            ]}
          />
        </Card>
      )}
    </>
  );
}

/**
 * -----------------------------------------------------------------------------
 * 11. AdminCreateDrive
 * -----------------------------------------------------------------------------
 * Admin schedules placement drives for Admin-approved company jobs and triggers
 * automatic notifications to Admins, Eligible Coordinators & Eligible Students.
 */
export function AdminCreateDrive() {
  const {
    data: jobsData,
    loading: jobsLoading,
    error: jobsError,
    reload: reloadJobs
  } = useLoad('/admin/drives/jobs');
  const {
    data: drivesData,
    loading: drivesLoading,
    error: drivesError,
    reload: reloadDrives
  } = useLoad('/admin/drives');
  const { execute, message, setMessage, error } = useAction();

  const [companyFilter, setCompanyFilter] = useState('ALL');
  const [jobSearch, setJobSearch] = useState('');
  const [driveModal, setDriveModal] = useState(null);
  const [modalError, setModalError] = useState('');
  const [modalBusy, setModalBusy] = useState(false);

  const jobs = jobsData || [];
  const drives = drivesData || [];

  const companyOptions = [...new Map(
    jobs.filter((j) => j.company).map((j) => [j.company.id, j.company.name])
  ).entries()].sort((a, b) => a[1].localeCompare(b[1]));

  const filteredJobs = jobs.filter((j) => {
    if (companyFilter !== 'ALL' && j.company?.id !== companyFilter) return false;
    const q = jobSearch.trim().toLowerCase();
    if (!q) return true;
    return [j.title, j.company?.name, j.location, j.jobType]
      .filter(Boolean)
      .some((v) => v.toLowerCase().includes(q));
  });

  const scheduledCount = drives.filter((d) => d.status === 'SCHEDULED').length;
  const totalAttended = drives.reduce((sum, d) => sum + (d._count?.attendances || 0), 0);

  const statItems = [
    { value: jobs.length, label: 'Approved Jobs', icon: 'approvals', note: 'Ready to schedule drive' },
    { value: drives.length, label: 'Total Drives', icon: 'calendar', note: 'All scheduled drives' },
    { value: scheduledCount, label: 'Upcoming / Active', icon: 'jobs', note: 'Scheduled drives' },
    { value: totalAttended, label: 'Total Attended', icon: 'students', note: 'Marked in Drive Attend' }
  ];

  function openScheduleForJob(job) {
    setModalError('');
    setDriveModal({
      mode: 'CREATE',
      job,
      title: `${job.company?.name || 'Company'} — ${job.title} Drive`,
      driveDate: '',
      venue: job.location || 'Periyar University Placement Hall',
      notes: '',
      status: 'SCHEDULED'
    });
  }

  function openEditDrive(drive) {
    setModalError('');
    setDriveModal({
      mode: 'EDIT',
      drive,
      job: drive.job,
      title: drive.title,
      driveDate: toLocalDateTimeInput(drive.driveDate),
      venue: drive.venue,
      notes: drive.notes || '',
      status: drive.status || 'SCHEDULED'
    });
  }

  async function submitDriveModal(e) {
    e.preventDefault();
    setModalError('');
    if (!driveModal.driveDate) {
      setModalError('Please select Drive Date & Time');
      return;
    }

    const isoDate = new Date(driveModal.driveDate);
    if (Number.isNaN(isoDate.getTime())) {
      setModalError('Invalid Drive Date & Time');
      return;
    }

    const payload = {
      title: driveModal.title,
      driveDate: isoDate.toISOString(),
      venue: driveModal.venue,
      notes: driveModal.notes,
      ...(driveModal.mode === 'EDIT' ? { status: driveModal.status } : {})
    };

    setModalBusy(true);
    try {
      const res =
        driveModal.mode === 'EDIT'
          ? await api.patch(`/admin/drives/${driveModal.drive.id}`, payload)
          : await api.post(`/admin/jobs/${driveModal.job.id}/drives`, payload);
      setMessage(res.data?.message || 'Placement drive saved');
      setDriveModal(null);
      reloadDrives();
      reloadJobs();
    } catch (err) {
      setModalError(errorText(err));
    } finally {
      setModalBusy(false);
    }
  }

  if (jobsLoading && drivesLoading) return <Loading />;

  return (
    <>
      <PageHeading
        eyebrow="Campus Drive Scheduling"
        title="Create Placement Drive"
        description="Select any Admin-approved company job posting below to schedule a placement drive. Eligible students, department coordinators, and admins will be notified automatically."
      />

      <Notice message={message} />
      <Notice message={error || jobsError || drivesError} type="error" />

      <StatGrid items={statItems} />

      <Card title="1. Select Approved Company Job to Schedule Drive" style={{ marginTop: 20 }}>
        <div className="filter-inputs-grid" style={{ marginBottom: 14 }}>
          <div className="filter-search-wrap">
            <Search size={15} className="search-icon" />
            <input
              type="text"
              placeholder="Search approved job title, company, or location..."
              value={jobSearch}
              onChange={(e) => setJobSearch(e.target.value)}
            />
            {jobSearch && (
              <button className="filter-search-clear" onClick={() => setJobSearch('')}>
                <X size={14} />
              </button>
            )}
          </div>

          <select
            className="filter-dropdown"
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value)}
          >
            <option value="ALL">All Companies</option>
            {companyOptions.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>

          {(jobSearch || companyFilter !== 'ALL') && (
            <button
              className="filter-reset-action"
              onClick={() => {
                setJobSearch('');
                setCompanyFilter('ALL');
              }}
            >
              <RotateCcw size={13} /> Reset
            </button>
          )}
        </div>

        {jobsLoading ? (
          <Loading />
        ) : filteredJobs.length === 0 ? (
          <Empty
            icon={BriefcaseBusiness}
            title={
              jobs.length === 0
                ? 'No approved company jobs available'
                : 'No matching approved jobs'
            }
            text={
              jobs.length === 0
                ? 'Approve company job postings under Job Approvals first to schedule a drive.'
                : 'Clear your company filter or search query.'
            }
          />
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
              gap: 14
            }}
          >
            {filteredJobs.map((job) => (
              <div
                key={job.id}
                onClick={() => openScheduleForJob(job)}
                style={{
                  border: '1.5px solid #cbd5e1',
                  borderRadius: 12,
                  padding: 16,
                  background: '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 12
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#0f766e',
                      textTransform: 'uppercase',
                      letterSpacing: '0.03em'
                    }}
                  >
                    {job.company?.name || 'Recruiter'}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 8,
                      marginTop: 4
                    }}
                  >
                    <strong style={{ fontSize: 15.5, color: '#0f172a' }}>{job.title}</strong>
                    <Badge value={job.active ? 'ACTIVE' : 'DISABLED'} />
                  </div>
                  <div style={{ fontSize: 12.5, color: '#475569', marginTop: 6 }}>
                    {job.jobType} • {job.location} • Target: <strong>{driveTargetLabel(job)}</strong>
                  </div>
                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                    {job._count?.applications ?? 0} applications • {job._count?.drives ?? 0}{' '}
                    drives scheduled
                  </div>
                </div>

                <Button
                  icon={Calendar}
                  onClick={(e) => {
                    e.stopPropagation();
                    openScheduleForJob(job);
                  }}
                >
                  Schedule Drive
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card title="2. Scheduled Placement Drives" style={{ marginTop: 20 }}>
        {drivesLoading ? (
          <Loading />
        ) : drives.length === 0 ? (
          <Empty
            icon={Calendar}
            title="No drives scheduled yet"
            text="Select any approved company job card above to schedule a placement drive."
          />
        ) : (
          <DataTable
            rows={drives}
            columns={[
              {
                key: 'company',
                label: 'Company & Drive',
                render: (d) => (
                  <div>
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>
                      {d.company?.name || '—'}
                    </div>
                    <div style={{ fontSize: 13, color: '#334155', fontWeight: 500 }}>
                      {d.title}
                    </div>
                  </div>
                )
              },
              {
                key: 'job',
                label: 'Job & Eligible Depts',
                render: (d) => (
                  <div>
                    <div style={{ fontWeight: 600 }}>{d.job?.title || '—'}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>{driveTargetLabel(d.job)}</div>
                  </div>
                )
              },
              {
                key: 'driveDate',
                label: 'Date & Time',
                render: (d) => (
                  <span style={{ fontWeight: 600, color: '#102a43' }}>
                    {formatDateTime(d.driveDate)}
                  </span>
                )
              },
              { key: 'venue', label: 'Venue' },
              {
                key: 'status',
                label: 'Status',
                render: (d) => <DriveStatusBadge status={d.status} />
              },
              {
                key: 'attended',
                label: 'Attended',
                render: (d) => (
                  <span style={{ fontWeight: 700, color: '#0f766e' }}>
                    {d._count?.attendances ?? 0} Students
                  </span>
                )
              },
              {
                key: 'id',
                label: 'Actions',
                render: (d) => (
                  <div className="mini-actions">
                    <button className="mini-btn primary" onClick={() => openEditDrive(d)}>
                      <Pencil size={13} /> Edit
                    </button>
                    <button
                      className="mini-btn danger"
                      onClick={async () => {
                        if (
                          confirm(
                            `Delete placement drive "${d.title}"? Attendance records for this drive will also be removed.`
                          )
                        ) {
                          const res = await execute(() => api.delete(`/admin/drives/${d.id}`));
                          if (res) {
                            reloadDrives();
                            reloadJobs();
                          }
                        }
                      }}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                )
              }
            ]}
          />
        )}
      </Card>

      {driveModal && (
        <Modal
          title={
            driveModal.mode === 'EDIT'
              ? 'Update Placement Drive'
              : `Schedule Drive — ${driveModal.job?.company?.name || ''}`
          }
          onClose={() => setDriveModal(null)}
        >
          <form onSubmit={submitDriveModal}>
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 10,
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                marginBottom: 14,
                fontSize: 13
              }}
            >
              <div>
                <strong>Company & Job:</strong> {driveModal.job?.company?.name} —{' '}
                {driveModal.job?.title}
              </div>
              <div style={{ color: '#475569', marginTop: 2 }}>
                <strong>Notification Targets:</strong> University Admins +{' '}
                {driveTargetLabel(driveModal.job)} Coordinators & Eligible Students
              </div>
            </div>

            <div className="field-grid">
              <label className="form-field field-wide">
                <span>
                  Drive Title / Round <em>*</em>
                </span>
                <input
                  type="text"
                  required
                  value={driveModal.title}
                  onChange={(e) => setDriveModal((m) => ({ ...m, title: e.target.value }))}
                  placeholder="e.g. Zoho On-Campus Technical Drive"
                />
              </label>

              <label className="form-field">
                <span>
                  Drive Date & Time <em>*</em>
                </span>
                <input
                  type="datetime-local"
                  required
                  value={driveModal.driveDate}
                  onChange={(e) => setDriveModal((m) => ({ ...m, driveDate: e.target.value }))}
                />
              </label>

              <label className="form-field">
                <span>
                  Venue / Location <em>*</em>
                </span>
                <input
                  type="text"
                  required
                  value={driveModal.venue}
                  onChange={(e) => setDriveModal((m) => ({ ...m, venue: e.target.value }))}
                  placeholder="e.g. Placement Seminar Hall / Online"
                />
              </label>

              {driveModal.mode === 'EDIT' && (
                <label className="form-field field-wide">
                  <span>Drive Status</span>
                  <select
                    value={driveModal.status}
                    onChange={(e) => setDriveModal((m) => ({ ...m, status: e.target.value }))}
                  >
                    <option value="SCHEDULED">Scheduled</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                </label>
              )}

              <label className="form-field field-wide">
                <span>Instructions / Reporting Notes</span>
                <textarea
                  rows={3}
                  value={driveModal.notes}
                  onChange={(e) => setDriveModal((m) => ({ ...m, notes: e.target.value }))}
                  placeholder="Reporting time, dress code, resume copies / ID card..."
                />
              </label>
            </div>

            <Notice type="error" message={modalError} />

            <div className="form-actions">
              <Button variant="ghost" onClick={() => setDriveModal(null)}>
                Cancel
              </Button>
              <Button type="submit" icon={Calendar} disabled={modalBusy}>
                {modalBusy
                  ? 'Saving & Notifying...'
                  : driveModal.mode === 'EDIT'
                    ? 'Update Drive & Notify'
                    : 'Create Drive & Send Notifications'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

/**
 * -----------------------------------------------------------------------------
 * 12. AdminOtherOpportunities
 * -----------------------------------------------------------------------------
 * Admin posts external / university-shared job opportunities apart from company jobs;
 * active opportunities automatically appear on the public Home Page.
 */
export function AdminOtherOpportunities() {
  const { data, loading, error: loadError, reload } = useLoad('/admin/other-opportunities');
  const { execute, message, setMessage, error } = useAction();

  const [modal, setModal] = useState(null);
  const [attachment, setAttachment] = useState({
    attachmentFileId: null,
    attachmentName: null,
    attachmentMime: null
  });
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('ALL');

  function openOpportunityModal(item) {
    setAttachment({
      attachmentFileId: item.attachmentFileId || null,
      attachmentName: item.attachmentName || null,
      attachmentMime: item.attachmentMime || null
    });
    setModal(item);
  }

  const items = data || [];
  const now = new Date();

  const isExpired = (r) => Boolean(r.deadline && new Date(r.deadline) < now);
  const isLive = (r) => Boolean(r.active && !isExpired(r));

  const tabCounts = {
    ALL: items.length,
    LIVE: items.filter(isLive).length,
    HIDDEN: items.filter((r) => !r.active).length,
    EXPIRED: items.filter((r) => r.active && isExpired(r)).length
  };

  const filtered = items.filter((r) => {
    if (tab === 'LIVE' && !isLive(r)) return false;
    if (tab === 'HIDDEN' && r.active) return false;
    if (tab === 'EXPIRED' && !(r.active && isExpired(r))) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [r.title, r.organization, r.jobType, r.location, r.eligibility, r.salary]
      .filter(Boolean)
      .some((v) => v.toLowerCase().includes(q));
  });

  const statItems = [
    { value: items.length, label: 'Total Posted', icon: 'jobs', note: 'All external job posts' },
    { value: tabCounts.LIVE, label: 'Live on Home Page', icon: 'approvals', note: 'Visible to all visitors' },
    { value: tabCounts.HIDDEN, label: 'Hidden / Draft', icon: 'departments', note: 'Not shown on Home Page' },
    { value: tabCounts.EXPIRED, label: 'Past Deadline', icon: 'calendar', note: 'Auto-hidden from Home Page' }
  ];

  const fields = [
    {
      name: 'title',
      label: 'Job Role / Opportunity Title',
      required: true,
      placeholder: 'e.g. Off-Campus Graduate Trainee / TNPSC / Apprenticeship'
    },
    {
      name: 'organization',
      label: 'Company / Organization Name',
      required: true,
      placeholder: 'e.g. TCS / Infosys / Tamil Nadu Govt'
    },
    {
      name: 'jobType',
      label: 'Opportunity Type',
      placeholder: 'e.g. Off-Campus, Full Time, Internship, Govt / PSU, Walk-in'
    },
    { name: 'location', label: 'Location', placeholder: 'e.g. Chennai / Bengaluru / Remote' },
    { name: 'salary', label: 'Salary / Stipend', placeholder: 'e.g. 4.5 LPA or ₹25,000/month' },
    {
      name: 'eligibility',
      label: 'Eligibility Criteria',
      placeholder: 'e.g. Any UG / PG 2025 & 2026 Batch'
    },
    { name: 'deadline', label: 'Last Date to Apply (Optional)', type: 'date' },
    {
      name: 'applyLink',
      label: 'External Apply Link (URL)',
      type: 'url',
      placeholder: 'https://careers.company.com/apply'
    },
    {
      name: 'active',
      label: 'Home Page Visibility',
      type: 'select',
      options: [
        { label: 'Active — Show on Home Page', value: 'true' },
        { label: 'Hidden — Do not show', value: 'false' }
      ]
    },
    {
      name: 'description',
      label: 'Job Description & Instructions',
      type: 'textarea',
      wide: true,
      rows: 4,
      placeholder: 'Selection process, documents required, how to apply...'
    }
  ];

  const columns = [
    {
      key: 'title',
      label: 'Job Role & Organization',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 700, color: '#0f172a' }}>{r.title}</div>
          <div style={{ fontSize: 12.5, color: '#0f766e', fontWeight: 600 }}>{r.organization}</div>
          <div style={{ fontSize: 12, color: '#64748b' }}>
            {[r.jobType, r.location, r.salary].filter(Boolean).join(' • ') || '—'}
          </div>
        </div>
      )
    },
    {
      key: 'eligibility',
      label: 'Eligibility & Link',
      render: (r) => (
        <div>
          <div style={{ fontSize: 13 }}>{r.eligibility || 'Open to eligible candidates'}</div>
          {r.applyLink && (
            <a
              href={r.applyLink}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 12,
                color: '#1d4ed8',
                marginTop: 4,
                fontWeight: 600
              }}
            >
              Apply Link <ExternalLink size={12} />
            </a>
          )}
          {r.attachmentFileId && (
            <div style={{ marginTop: 6 }}>
              <JobAttachment job={r} compact />
            </div>
          )}
        </div>
      )
    },
    {
      key: 'deadline',
      label: 'Last Date',
      render: (r) => (r.deadline ? <DateFmt value={r.deadline} /> : <span className="muted">No Expiry</span>)
    },
    {
      key: 'status',
      label: 'Home Page Status',
      render: (r) => {
        const state = !r.active ? 'HIDDEN' : isExpired(r) ? 'EXPIRED' : 'LIVE';
        const style =
          state === 'LIVE'
            ? { bg: '#ecfdf5', color: '#065f46', border: '#a7f3d0', text: 'Live on Home' }
            : state === 'EXPIRED'
              ? { bg: '#fffbeb', color: '#b45309', border: '#fde68a', text: 'Expired' }
              : { bg: '#f1f5f9', color: '#475569', border: '#cbd5e1', text: 'Hidden' };
        return (
          <span
            style={{
              fontSize: 11.5,
              padding: '3px 9px',
              borderRadius: 999,
              fontWeight: 700,
              background: style.bg,
              color: style.color,
              border: `1px solid ${style.border}`
            }}
          >
            {style.text}
          </span>
        );
      }
    },
    {
      key: 'id',
      label: 'Actions',
      render: (r) => (
        <div className="mini-actions">
          <button
            className="mini-btn"
            onClick={async () => {
              const res = await execute(() =>
                api.patch(`/admin/other-opportunities/${r.id}`, { active: !r.active })
              );
              if (res) reload();
            }}
          >
            {r.active ? 'Hide' : 'Show'}
          </button>
          <button
            className="mini-btn primary"
            onClick={() =>
              openOpportunityModal({
                ...r,
                deadline: r.deadline ? new Date(r.deadline).toISOString().slice(0, 10) : '',
                active: r.active ? 'true' : 'false'
              })
            }
          >
            <Pencil size={13} /> Edit
          </button>
          <button
            className="mini-btn danger"
            onClick={async () => {
              if (confirm(`Delete opportunity "${r.title}"?`)) {
                const res = await execute(() =>
                  api.delete(`/admin/other-opportunities/${r.id}`)
                );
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
        eyebrow="Home Page Showcase"
        title="Other Job Opportunity"
        description="Post off-campus, walk-in, government, or external job opportunities independent of registered company logins. Active opportunities display directly on the Home Page."
        action={
          <Button
            icon={PlusCircle}
            onClick={() => openOpportunityModal({ jobType: 'Off-Campus', active: 'true' })}
          >
            Post Job Opportunity
          </Button>
        }
      />

      <Notice message={message} />
      <Notice message={error || loadError} type="error" />

      <StatGrid items={statItems} />

      <div className="filter-panel" style={{ marginTop: 20 }}>
        <div className="filter-pill-row">
          {[
            { id: 'ALL', label: 'All Posted' },
            { id: 'LIVE', label: 'Live on Home Page' },
            { id: 'HIDDEN', label: 'Hidden' },
            { id: 'EXPIRED', label: 'Expired' }
          ].map((t) => (
            <button
              key={t.id}
              className={`filter-pill ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              <span>{t.label}</span>
              <span className="pill-count">{tabCounts[t.id] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="filter-inputs-grid">
          <div className="filter-search-wrap">
            <Search size={15} className="search-icon" />
            <input
              type="text"
              placeholder="Search role, company, location, eligibility..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button className="filter-search-clear" onClick={() => setSearch('')}>
                <X size={14} />
              </button>
            )}
          </div>
          {(search || tab !== 'ALL') && (
            <button
              className="filter-reset-action"
              onClick={() => {
                setSearch('');
                setTab('ALL');
              }}
            >
              <RotateCcw size={13} /> Reset
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <Loading />
      ) : filtered.length === 0 ? (
        <Card>
          <Empty
            icon={BriefcaseBusiness}
            title={
              items.length === 0
                ? 'No external job opportunities posted yet'
                : 'No matching opportunities'
            }
            text='Click "Post Job Opportunity" to publish an off-campus / external opportunity on the main Home Page.'
          />
        </Card>
      ) : (
        <Card>
          <DataTable rows={filtered} columns={columns} />
        </Card>
      )}

      {modal && (
        <Modal
          title={modal.id ? 'Edit Job Opportunity' : 'Post Other Job Opportunity'}
          wide
          onClose={() => setModal(null)}
        >
          <CrudForm
            title={
              modal.id
                ? `Updating ${modal.title}`
                : 'Published active opportunities appear immediately on the Home Page'
            }
            fields={fields}
            initial={modal}
            submitLabel={modal.id ? 'Save Changes' : 'Publish to Home Page'}
            onSave={(vals) => {
              const payload = {
                ...vals,
                ...attachment,
                active: vals.active !== 'false'
              };
              return modal.id
                ? api.patch(`/admin/other-opportunities/${modal.id}`, payload)
                : api.post('/admin/other-opportunities', payload);
            }}
            onClose={(saved) => {
              const wasEdit = Boolean(modal?.id);
              setModal(null);
              if (saved) {
                setMessage(wasEdit ? 'Job opportunity updated' : 'Job opportunity published to Home Page');
                reload();
              }
            }}
          >
            <JobAttachmentPicker
              purpose="other_opportunity"
              label="Brochure / Circular / Flyer Attachment (Optional — PDF or Image, max 10 MB)"
              uploadTitle="Upload Opportunity PDF or Poster Image"
              value={attachment}
              onChange={setAttachment}
            />
          </CrudForm>
        </Modal>
      )}
    </>
  );
}

/**
 * -----------------------------------------------------------------------------
 * 12. AdminAppliedStudents
 * -----------------------------------------------------------------------------
 * Browse all approved jobs and drill down into applied students per job with
 * candidate details, resume profile viewer, applied counts, and Excel export.
 */
export function AdminAppliedStudents() {
  const { data: approvedJobs, loading: jobsLoading, error: jobsError } = useLoad(
    '/admin/applied-students/jobs'
  );
  const [selectedJobId, setSelectedJobId] = useState(null);
  const {
    data: detail,
    loading: detailLoading,
    error: detailError
  } = useLoad(selectedJobId ? `/admin/applied-students/jobs/${selectedJobId}` : null, [
    selectedJobId
  ]);

  const [selectedApp, setSelectedApp] = useState(null);
  const [companyModal, setCompanyModal] = useState(null);

  // View 1 filters (Approved Jobs Overview)
  const [jobSearch, setJobSearch] = useState('');
  const [jobTab, setJobTab] = useState('ALL');
  const [companyFilter, setCompanyFilter] = useState('ALL');
  const [jobSort, setJobSort] = useState('most_applied');

  // View 2 filters (Applied Students Drill-Down)
  const [studentSearch, setStudentSearch] = useState('');
  const [statusTab, setStatusTab] = useState('ALL');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [genderFilter, setGenderFilter] = useState('ALL');
  const [studentSort, setStudentSort] = useState('newest');

  const jobs = approvedJobs || [];
  const totalAppliedAcrossAll = jobs.reduce((sum, j) => sum + (j.counts?.total || 0), 0);
  const jobsWithApplicants = jobs.filter((j) => (j.counts?.total || 0) > 0).length;
  const totalSelectedAcrossAll = jobs.reduce((sum, j) => sum + (j.counts?.selected || 0), 0);
  const activeWindowJobs = jobs.filter(
    (j) => j.active && !j.archived && new Date(j.deadline).getTime() >= Date.now()
  ).length;

  const uniqueCompanies = Array.from(
    new Set(jobs.map((j) => j.company?.name).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));

  const jobTabCounts = {
    ALL: jobs.length,
    WITH_APPS: jobsWithApplicants,
    ACTIVE: activeWindowJobs,
    CLOSED: jobs.filter((j) => new Date(j.deadline).getTime() < Date.now()).length,
    ZERO_APPS: jobs.filter((j) => (j.counts?.total || 0) === 0).length
  };

  const isJobFiltered =
    jobSearch.trim() !== '' ||
    jobTab !== 'ALL' ||
    companyFilter !== 'ALL' ||
    jobSort !== 'most_applied';

  function resetJobFilters() {
    setJobSearch('');
    setJobTab('ALL');
    setCompanyFilter('ALL');
    setJobSort('most_applied');
  }

  const filteredJobs = jobs
    .filter((j) => {
      const count = j.counts?.total || 0;
      const isExpired = new Date(j.deadline).getTime() < Date.now();
      if (jobTab === 'WITH_APPS' && count === 0) return false;
      if (jobTab === 'ACTIVE' && (!j.active || j.archived || isExpired)) return false;
      if (jobTab === 'CLOSED' && !isExpired) return false;
      if (jobTab === 'ZERO_APPS' && count > 0) return false;

      if (companyFilter !== 'ALL' && j.company?.name !== companyFilter) return false;

      if (jobSearch.trim()) {
        const q = jobSearch.toLowerCase();
        const matchTitle = j.title?.toLowerCase().includes(q);
        const matchCompany = j.company?.name?.toLowerCase().includes(q);
        const matchLoc = j.location?.toLowerCase().includes(q);
        const matchType = j.jobType?.toLowerCase().includes(q);
        if (!matchTitle && !matchCompany && !matchLoc && !matchType) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (jobSort === 'most_applied') return (b.counts?.total || 0) - (a.counts?.total || 0);
      if (jobSort === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
      if (jobSort === 'deadline') return new Date(a.deadline) - new Date(b.deadline);
      if (jobSort === 'title') return (a.title || '').localeCompare(b.title || '');
      if (jobSort === 'company')
        return (a.company?.name || '').localeCompare(b.company?.name || '');
      return 0;
    });

  function resetStudentFilters() {
    setStudentSearch('');
    setStatusTab('ALL');
    setDeptFilter('ALL');
    setGenderFilter('ALL');
    setStudentSort('newest');
  }

  const currentJob =
    detail?.job || jobs.find((j) => j.id === selectedJobId) || null;
  const applications = detail?.applications || [];
  const counts = detail?.counts || currentJob?.counts || {
    total: 0,
    applied: 0,
    shortlisted: 0,
    selected: 0,
    rejected: 0
  };

  const deptOptions = Array.from(
    new Set(applications.map((a) => a.student?.department?.name).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));

  const isStudentFiltered =
    studentSearch.trim() !== '' ||
    statusTab !== 'ALL' ||
    deptFilter !== 'ALL' ||
    genderFilter !== 'ALL' ||
    studentSort !== 'newest';

  const filteredApplications = applications
    .filter((a) => {
      if (statusTab !== 'ALL' && a.status !== statusTab) return false;
      if (deptFilter !== 'ALL' && a.student?.department?.name !== deptFilter) return false;
      if (genderFilter !== 'ALL' && (a.student?.gender || '') !== genderFilter) return false;

      if (studentSearch.trim()) {
        const q = studentSearch.toLowerCase();
        const matchReg = a.student?.registrationNo?.toLowerCase().includes(q);
        const matchName = a.student?.user?.fullName?.toLowerCase().includes(q);
        const matchEmail = a.student?.user?.email?.toLowerCase().includes(q);
        const matchPhone = a.student?.phone?.toLowerCase().includes(q);
        const matchDept = a.student?.department?.name?.toLowerCase().includes(q);
        const matchProg = a.student?.programme?.name?.toLowerCase().includes(q);
        if (
          !matchReg &&
          !matchName &&
          !matchEmail &&
          !matchPhone &&
          !matchDept &&
          !matchProg
        ) {
          return false;
        }
      }
      return true;
    })
    .sort((a, b) => {
      if (studentSort === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
      if (studentSort === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
      if (studentSort === 'name')
        return (a.student?.user?.fullName || '').localeCompare(
          b.student?.user?.fullName || ''
        );
      if (studentSort === 'regNo')
        return (a.student?.registrationNo || '').localeCompare(
          b.student?.registrationNo || ''
        );
      if (studentSort === 'department')
        return (a.student?.department?.name || '').localeCompare(
          b.student?.department?.name || ''
        );
      return 0;
    });

  const formatJobSalary = (j) => {
    if (!j) return 'Disclosed on interview';
    if (j.salaryMin && j.salaryMax) {
      return `${j.salaryMin}–${j.salaryMax} ${j.salaryUnit || 'LPA'}`;
    }
    if (j.salaryMin || j.salaryMax) {
      return `${j.salaryMin || j.salaryMax} ${j.salaryUnit || 'LPA'}`;
    }
    return 'Disclosed on interview';
  };

  const applicantColumns = [
    {
      key: 'registrationNo',
      label: 'Reg. No.',
      render: (r) => (
        <strong style={{ fontSize: 12.5, color: '#0f233a' }}>
          {r.student?.registrationNo || '—'}
        </strong>
      )
    },
    {
      key: 'name',
      label: 'Student',
      render: (r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {r.student?.photoFileId ? (
            <img
              src={fileUrl(r.student.photoFileId)}
              alt={r.student?.user?.fullName}
              style={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                objectFit: 'cover',
                border: '1px solid #cbd5e1',
                flexShrink: 0
              }}
              crossOrigin="anonymous"
            />
          ) : (
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                background: '#e2e8f0',
                color: '#475569',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 12,
                fontWeight: 700,
                flexShrink: 0
              }}
            >
              {(r.student?.user?.fullName || 'S').slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <div style={{ fontWeight: 600, color: '#0f233a' }}>
              {r.student?.user?.fullName || '—'}
            </div>
            <div style={{ fontSize: 11.5, color: '#64748b' }}>
              {r.student?.user?.email || '—'}
            </div>
          </div>
        </div>
      )
    },
    {
      key: 'gender',
      label: 'Gender',
      render: (r) => r.student?.gender || '—'
    },
    {
      key: 'phone',
      label: 'Phone Number',
      render: (r) => r.student?.phone || '—'
    },
    {
      key: 'department',
      label: 'Department & Programme',
      render: (r) => (
        <div>
          <div style={{ fontSize: 13, fontWeight: 500, color: '#1e293b' }}>
            {r.student?.department?.name || '—'}
          </div>
          <div style={{ fontSize: 11.5, color: '#64748b' }}>
            {r.student?.programme?.name || '—'} · Batch {r.student?.passingYear || '—'}
          </div>
        </div>
      )
    },
    {
      key: 'createdAt',
      label: 'Applied On',
      render: (r) => <DateFmt value={r.createdAt} />
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <Badge value={r.status} />
          {r.status === 'SELECTED' && (
            <small style={{ fontSize: 11, fontWeight: 600, color: '#0e7490' }}>
              Offer: {r.offerStatus || 'PENDING'}
            </small>
          )}
        </div>
      )
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <button
          className="mini-btn primary"
          onClick={() => setSelectedApp(r)}
          style={{ fontWeight: 600 }}
        >
          View Resume
        </button>
      )
    }
  ];

  return (
    <>
      <Notice message={jobsError || (selectedJobId ? detailError : '')} type="error" />

      {/* VIEW 1: APPROVED JOBS LIST */}
      {!selectedJobId && (
        <>
          <PageHeading
            eyebrow="Application monitoring"
            title="Applied Students"
            description="View all approved campus job postings. Click any job below to view applied counts, student details, and download Excel reports."
            action={
              totalAppliedAcrossAll > 0 && (
                <ExportButton
                  onClick={() =>
                    download(
                      '/admin/applied-students/export',
                      'all_approved_jobs_applied_students.xlsx'
                    )
                  }
                />
              )
            }
          />

          <StatGrid
            items={[
              {
                label: 'Approved Jobs',
                value: jobs.length,
                icon: 'approvals',
                note: `${activeWindowJobs} open now`
              },
              {
                label: 'Total Applications',
                value: totalAppliedAcrossAll,
                icon: 'applications',
                note: 'Across approved jobs'
              },
              {
                label: 'Jobs With Applicants',
                value: jobsWithApplicants,
                icon: 'jobs',
                note: `${jobs.length - jobsWithApplicants} zero applicants`
              },
              {
                label: 'Selected Candidates',
                value: totalSelectedAcrossAll,
                icon: 'reports',
                note: 'Offers issued'
              }
            ]}
          />

          <div className="filter-panel">
            <div className="filter-pill-row">
              {[
                { id: 'ALL', label: 'All Approved Jobs' },
                { id: 'WITH_APPS', label: 'With Applied Students' },
                { id: 'ACTIVE', label: 'Active Window' },
                { id: 'CLOSED', label: 'Deadline Closed' },
                { id: 'ZERO_APPS', label: 'Zero Applicants' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  className={`filter-pill ${jobTab === tab.id ? 'active' : ''}`}
                  onClick={() => setJobTab(tab.id)}
                >
                  <span>{tab.label}</span>
                  <span className="pill-count">{jobTabCounts[tab.id] ?? 0}</span>
                </button>
              ))}
            </div>

            <div className="filter-inputs-grid">
              <div className="filter-search-wrap">
                <Search size={15} className="search-icon" />
                <input
                  type="text"
                  placeholder="Search approved job title, company name, location..."
                  value={jobSearch}
                  onChange={(e) => setJobSearch(e.target.value)}
                />
                {jobSearch && (
                  <button className="filter-search-clear" onClick={() => setJobSearch('')}>
                    <X size={14} />
                  </button>
                )}
              </div>

              <select
                className="filter-dropdown"
                value={companyFilter}
                onChange={(e) => setCompanyFilter(e.target.value)}
              >
                <option value="ALL">All Companies ({uniqueCompanies.length})</option>
                {uniqueCompanies.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                className="filter-dropdown"
                value={jobSort}
                onChange={(e) => setJobSort(e.target.value)}
              >
                <option value="most_applied">Sort: Most Applied Students</option>
                <option value="newest">Sort: Newest Postings</option>
                <option value="deadline">Sort: Deadline Soonest</option>
                <option value="title">Sort: Job Title (A–Z)</option>
                <option value="company">Sort: Company Name (A–Z)</option>
              </select>

              {isJobFiltered && (
                <button className="filter-reset-action" onClick={resetJobFilters}>
                  <RotateCcw size={13} /> Reset Filters
                </button>
              )}
            </div>

            <div className="filter-meta-bar">
              <span>
                Showing <strong>{filteredJobs.length}</strong> of <strong>{jobs.length}</strong> approved jobs
                {isJobFiltered && ' (filtered)'}
              </span>
              {isJobFiltered && (
                <span style={{ color: '#0e7043' }}>✓ Filters Active</span>
              )}
            </div>
          </div>

          {jobsLoading ? (
            <Loading />
          ) : jobs.length === 0 ? (
            <Card>
              <Empty
                title="No Approved Jobs Available"
                text="Once recruiters post jobs and Placement Administration approves them, they will appear here with applied student details."
              />
            </Card>
          ) : filteredJobs.length === 0 ? (
            <Card>
              <div className="filter-empty-state">
                <SlidersHorizontal size={34} style={{ color: '#94a3b8' }} />
                <strong>No matching approved jobs found</strong>
                <span>Try clearing your search query or selecting another filter tab.</span>
                {isJobFiltered && (
                  <div style={{ marginTop: 8 }}>
                    <Button variant="outline" icon={RotateCcw} onClick={resetJobFilters}>
                      Clear Filters
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          ) : (
            <div className="applicants-jobs-grid">
              {filteredJobs.map((job) => {
                const count = job.counts?.total || 0;
                const shortlisted = job.counts?.shortlisted || 0;
                const selectedCount = job.counts?.selected || 0;
                const isExpired = new Date(job.deadline).getTime() < Date.now();

                return (
                  <div
                    key={job.id}
                    className="applicant-job-card"
                    onClick={() => {
                      resetStudentFilters();
                      setSelectedJobId(job.id);
                    }}
                  >
                    <div
                      className={`applicant-job-card-top ${count > 0 ? 'has-applicants' : ''}`}
                    />
                    <div className="applicant-job-card-body">
                      <div className="applicant-job-card-header">
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: 12,
                              fontWeight: 700,
                              color: '#0e7490',
                              marginBottom: 4,
                              display: 'flex',
                              alignItems: 'center',
                              gap: 5
                            }}
                          >
                            <Building2 size={13} /> {job.company?.name || 'Company'}
                          </div>
                          <h3 className="applicant-job-card-title">{job.title}</h3>
                        </div>
                        <div className="applicant-job-badges">
                          <Badge value="APPROVED" />
                          <Badge
                            value={job.archived ? 'Archived' : job.active ? 'Active' : 'Inactive'}
                          />
                        </div>
                      </div>

                      <div className="applicant-job-meta-list">
                        <div className="applicant-job-meta-item">
                          <BriefcaseBusiness size={14} />
                          <span>
                            {job.jobType} · {job.workMode || 'On-site'} · Openings:{' '}
                            <strong>{job.openings ?? 0}</strong>
                          </span>
                        </div>
                        <div className="applicant-job-meta-item">
                          <MapPin size={14} />
                          <span>{job.location}</span>
                        </div>
                        <div className="applicant-job-meta-item">
                          <Award size={14} />
                          <span>Package: {formatJobSalary(job)}</span>
                        </div>
                        <div className="applicant-job-meta-item">
                          <Calendar size={14} />
                          <span>
                            Deadline: <DateFmt value={job.deadline} />
                          </span>
                          {isExpired && (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 3,
                                fontSize: 10,
                                fontWeight: 700,
                                background: '#fef2f2',
                                color: '#b91c1c',
                                border: '1px solid #fecaca',
                                padding: '1px 6px',
                                borderRadius: 999,
                                marginLeft: 6
                              }}
                            >
                              <AlertCircle size={10} /> Closed
                            </span>
                          )}
                        </div>
                      </div>

                      <div
                        className={`applicant-count-banner ${count > 0 ? 'active-applicants' : ''}`}
                      >
                        <span
                          className={`applicant-count-number ${count > 0 ? 'active-applicants' : ''}`}
                        >
                          <Users size={16} />
                          {count} {count === 1 ? 'Student Applied' : 'Students Applied'}
                        </span>
                        {(shortlisted > 0 || selectedCount > 0) && (
                          <span className="applicant-count-sub">
                            {selectedCount > 0
                              ? `${selectedCount} Selected`
                              : `${shortlisted} Shortlisted`}
                          </span>
                        )}
                      </div>

                      <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                        <button
                          className="btn btn-primary"
                          style={{ flex: 1, justifyContent: 'center' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            resetStudentFilters();
                            setSelectedJobId(job.id);
                          }}
                        >
                          View Applied ({count}) →
                        </button>
                        {count > 0 && (
                          <button
                            type="button"
                            className="btn btn-outline"
                            title={`Download Excel report for ${job.title}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              download(
                                `/admin/applied-students/export?jobId=${job.id}`,
                                `${(job.company?.name || 'company').replace(/\s+/g, '_')}_${(job.title || 'job').replace(/\s+/g, '_')}_applied_students.xlsx`
                              );
                            }}
                          >
                            <Download size={16} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* VIEW 2: SELECTED APPROVED JOB -> APPLIED STUDENTS LIST */}
      {selectedJobId && (
        <>
          <div className="applicant-drill-header">
            <div className="applicant-drill-left">
              <Button
                icon={ArrowLeft}
                variant="outline"
                onClick={() => {
                  setSelectedJobId(null);
                  setSelectedApp(null);
                  resetStudentFilters();
                }}
              >
                Back to Approved Jobs
              </Button>
              <div className="applicant-drill-info">
                <h2 className="applicant-drill-title">
                  {currentJob?.title || 'Loading job...'}
                </h2>
                <div className="applicant-drill-sub">
                  <strong>{currentJob?.company?.name || 'Company'}</strong>
                  <span>·</span>
                  <span>{currentJob?.jobType || '—'}</span>
                  <span>·</span>
                  <span>{currentJob?.location || '—'}</span>
                  {currentJob?.deadline && (
                    <>
                      <span>·</span>
                      <span>
                        Deadline: <DateFmt value={currentJob.deadline} />
                      </span>
                    </>
                  )}
                  <span>·</span>
                  <strong style={{ color: '#0e7043' }}>
                    Total Applied: {counts.total}
                  </strong>
                </div>
              </div>
            </div>

            <div className="applicant-drill-controls">
              <select
                className="job-switch-select"
                value={selectedJobId}
                onChange={(e) => {
                  resetStudentFilters();
                  setSelectedJobId(e.target.value);
                }}
              >
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.company?.name} — {j.title} ({j.counts?.total || 0} applied)
                  </option>
                ))}
              </select>

              {currentJob?.company && (
                <Button
                  variant="outline"
                  icon={Building2}
                  onClick={() => setCompanyModal(currentJob.company)}
                >
                  Company Profile
                </Button>
              )}

              <ExportButton
                onClick={() =>
                  download(
                    `/admin/applied-students/export?jobId=${selectedJobId}`,
                    `${(currentJob?.company?.name || 'company').replace(/\s+/g, '_')}_${(currentJob?.title || 'job').replace(/\s+/g, '_')}_applied_students.xlsx`
                  )
                }
              />
            </div>
          </div>

          <StatGrid
            items={[
              {
                label: 'Total Applied Students',
                value: counts.total,
                icon: 'coordinators',
                note: 'Submitted applications'
              },
              {
                label: 'Applied / Pending',
                value: counts.applied,
                icon: 'applications',
                note: 'Awaiting review'
              },
              {
                label: 'Shortlisted',
                value: counts.shortlisted,
                icon: 'approvals',
                note: 'Progressed in drive'
              },
              {
                label: 'Selected / Hired',
                value: counts.selected,
                icon: 'reports',
                note: `${counts.rejected} rejected`
              }
            ]}
          />

          <div className="filter-panel">
            <div className="filter-pill-row">
              {[
                { id: 'ALL', label: 'All Applied' },
                { id: 'APPLIED', label: 'Applied' },
                { id: 'SHORTLISTED', label: 'Shortlisted' },
                { id: 'SELECTED', label: 'Selected' },
                { id: 'REJECTED', label: 'Rejected' }
              ].map((t) => (
                <button
                  key={t.id}
                  className={`filter-pill ${statusTab === t.id ? 'active' : ''}`}
                  onClick={() => setStatusTab(t.id)}
                >
                  <span>{t.label}</span>
                  <span className="pill-count">
                    {t.id === 'ALL'
                      ? counts.total
                      : counts[t.id.toLowerCase()] ?? 0}
                  </span>
                </button>
              ))}
            </div>

            <div className="filter-inputs-grid">
              <div className="filter-search-wrap">
                <Search size={15} className="search-icon" />
                <input
                  type="text"
                  placeholder="Search student name, reg no, email, phone, department..."
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                />
                {studentSearch && (
                  <button
                    className="filter-search-clear"
                    onClick={() => setStudentSearch('')}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <select
                className="filter-dropdown"
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
              >
                <option value="ALL">All Departments ({deptOptions.length})</option>
                {deptOptions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              <select
                className="filter-dropdown"
                value={genderFilter}
                onChange={(e) => setGenderFilter(e.target.value)}
              >
                <option value="ALL">All Genders</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>

              <select
                className="filter-dropdown"
                value={studentSort}
                onChange={(e) => setStudentSort(e.target.value)}
              >
                <option value="newest">Sort: Applied Date (Newest)</option>
                <option value="oldest">Sort: Applied Date (Oldest)</option>
                <option value="name">Sort: Student Name (A–Z)</option>
                <option value="regNo">Sort: Reg. No. (Asc)</option>
                <option value="department">Sort: Department (A–Z)</option>
              </select>

              {isStudentFiltered && (
                <button className="filter-reset-action" onClick={resetStudentFilters}>
                  <RotateCcw size={13} /> Reset Filters
                </button>
              )}
            </div>

            <div className="filter-meta-bar">
              <span>
                Showing <strong>{filteredApplications.length}</strong> of{' '}
                <strong>{applications.length}</strong> applied students
                {isStudentFiltered && ' (filtered)'}
              </span>
              {isStudentFiltered && (
                <span style={{ color: '#0e7043' }}>✓ Filters Active</span>
              )}
            </div>
          </div>

          {detailLoading ? (
            <Loading />
          ) : applications.length === 0 ? (
            <Card>
              <Empty
                title="No Students Applied Yet"
                text={`No candidates have applied to "${currentJob?.title || 'this job'}" yet.`}
              />
            </Card>
          ) : filteredApplications.length === 0 ? (
            <Card>
              <div className="filter-empty-state">
                <SlidersHorizontal size={34} style={{ color: '#94a3b8' }} />
                <strong>No matching students found</strong>
                <span>Try adjusting your search or filter selections.</span>
                {isStudentFiltered && (
                  <div style={{ marginTop: 8 }}>
                    <Button variant="outline" icon={RotateCcw} onClick={resetStudentFilters}>
                      Clear Filters
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          ) : (
            <Card>
              <DataTable rows={filteredApplications} columns={applicantColumns} />
            </Card>
          )}
        </>
      )}

      {selectedApp && (
        <StudentResumeModal
          student={selectedApp.student}
          application={{ ...selectedApp, job: currentJob || selectedApp.job }}
          onClose={() => setSelectedApp(null)}
        />
      )}

      {companyModal && (
        <CompanyProfileModal
          company={companyModal}
          onClose={() => setCompanyModal(null)}
        />
      )}
    </>
  );
}
