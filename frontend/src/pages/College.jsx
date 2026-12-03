import React, { useState, useEffect } from 'react';
import { Save } from 'lucide-react';
import { api } from '../context/Auth.jsx';
import {
  PageHeading,
  StatGrid,
  Card,
  Button,
  useLoad,
  Loading,
  Notice,
  useAction,
  DateFmt
} from '../components/UI.jsx';

/**
 * Affiliated College Dashboard
 * Allows the college to enter and update ONLY:
 * - Total No. of Students
 * - No. of Students Placed
 */
export function CollegeDashboard() {
  const { data, loading, error, reload } = useLoad('/college/dashboard');
  const { execute, busy, message, error: saveError, setError } = useAction();

  const [totalStudents, setTotalStudents] = useState('0');
  const [placedStudents, setPlacedStudents] = useState('0');

  useEffect(() => {
    if (data?.college) {
      setTotalStudents(String(data.college.totalStudents ?? 0));
      setPlacedStudents(String(data.college.placedStudents ?? 0));
    }
  }, [data]);

  if (loading) return <Loading />;
  if (error) return <Notice type="error" message={error} />;

  const college = data?.college || {};
  const savedTotal = college.totalStudents ?? 0;
  const savedPlaced = college.placedStudents ?? 0;

  const statItems = [
    {
      value: savedTotal,
      label: 'Total No. of Students',
      icon: 'students',
      note: 'Submitted college total'
    },
    {
      value: savedPlaced,
      label: 'No. of Students Placed',
      icon: 'approvals',
      note: 'Reported placed count'
    }
  ];

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    const total = Number(totalStudents);
    const placed = Number(placedStudents);

    if (!Number.isInteger(total) || total < 0) {
      setError('Total No. of Students must be a valid non-negative integer');
      return;
    }
    if (!Number.isInteger(placed) || placed < 0) {
      setError('No. of Students Placed must be a valid non-negative integer');
      return;
    }
    if (placed > total) {
      setError('No. of Students Placed cannot exceed Total No. of Students');
      return;
    }

    const res = await execute(() =>
      api.patch('/college/counts', {
        totalStudents: total,
        placedStudents: placed
      })
    );
    if (res) {
      reload();
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="Affiliated College Portal"
        title={college.name || 'College Placement Count'}
        description={`Account: ${college.user?.email || '—'}`}
      />

      <Notice message={message} />
      <Notice message={saveError} type="error" />

      <StatGrid items={statItems} />

      <Card title="Update Student Placement Count" style={{ marginTop: 20, maxWidth: 640 }}>
        <form onSubmit={handleSubmit}>
          <div className="field-grid">
            <label className="form-field">
              <span>
                Total No. of Students <em>*</em>
              </span>
              <input
                type="number"
                min="0"
                step="1"
                required
                value={totalStudents}
                onChange={(e) => setTotalStudents(e.target.value)}
                placeholder="Enter total number of students"
              />
            </label>

            <label className="form-field">
              <span>
                No. of Students Placed <em>*</em>
              </span>
              <input
                type="number"
                min="0"
                step="1"
                required
                value={placedStudents}
                onChange={(e) => setPlacedStudents(e.target.value)}
                placeholder="Enter number of placed students"
              />
            </label>
          </div>

          <div
            style={{
              marginTop: 18,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12
            }}
          >
            <span className="muted" style={{ fontSize: 12.5 }}>
              Last updated: <DateFmt value={college.updatedAt} />
            </span>
            <Button type="submit" icon={Save} disabled={busy}>
              {busy ? 'Saving...' : 'Save Counts'}
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}
