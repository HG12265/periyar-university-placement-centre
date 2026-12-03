/**
 * ============================================================================
 * PERIYAR UNIVERSITY PLACEMENT PORTAL - AFFILIATED COLLEGE ROUTES
 * ============================================================================
 *
 * Provides endpoints for Affiliated Colleges (`AFFILIATED_COLLEGE`):
 * - GET    /api/college/dashboard         - Summary KPIs, dept/year breakdown & recent placed students
 * - PATCH  /api/college/profile           - Update optional college metadata (code, city, phone)
 * - GET    /api/college/placements        - Filterable list of placed students
 * - POST   /api/college/placements        - Record a newly placed student (10 required fields)
 * - PATCH  /api/college/placements/:id    - Update an existing placed student record
 * - DELETE /api/college/placements/:id    - Delete a placed student record
 * - GET    /api/college/placements/export - Export placed student list as Excel (.xlsx)
 */

import { Router } from 'express';
import {
  db,
  asyncRoute,
  fail,
  cleaned,
  audit
} from '../lib/core.js';
import { collegeId } from '../middleware/auth.js';
import {
  parsePlacementPayload,
  buildPlacementWhere,
  summarizePlacements,
  exportPlacementsWorkbook
} from '../lib/affiliated.js';

const r = Router();

r.get(
  '/dashboard',
  asyncRoute(async (req, res) => {
    const cid = collegeId(req);
    const [college, items] = await Promise.all([
      db.affiliatedCollege.findUnique({
        where: { id: cid },
        include: {
          user: { select: { email: true, fullName: true, status: true } }
        }
      }),
      db.affiliatedCollegePlacement.findMany({
        where: { collegeId: cid },
        orderBy: [{ passingYear: 'desc' }, { createdAt: 'desc' }]
      })
    ]);

    const summary = summarizePlacements(items);
    const years = [...new Set(items.map((x) => x.passingYear))].sort((a, b) => b - a);
    const departments = [...new Set(items.map((x) => x.department.trim()).filter(Boolean))].sort();

    res.json({
      college,
      stats: {
        totalPlacements: summary.totalPlacements,
        uniqueCompanies: summary.uniqueCompanies,
        uniqueDepartments: summary.uniqueDepartments,
        latestYear: years[0] || null
      },
      byDepartment: summary.byDepartment,
      byYear: summary.byYear,
      years,
      departments,
      recent: items.slice(0, 8)
    });
  })
);

r.patch(
  '/profile',
  asyncRoute(async (req, res) => {
    const cid = collegeId(req);
    const updated = await db.affiliatedCollege.update({
      where: { id: cid },
      data: {
        code: cleaned(req.body.code, 60) || null,
        city: cleaned(req.body.city, 120) || null,
        phone: cleaned(req.body.phone, 40) || null
      }
    });
    await audit(req.user.id, 'UPDATE', 'affiliatedCollegeProfile', cid);
    res.json(updated);
  })
);

r.get(
  '/placements',
  asyncRoute(async (req, res) => {
    const cid = collegeId(req);
    const where = buildPlacementWhere(req.query, cid);

    const [items, allForFacets] = await Promise.all([
      db.affiliatedCollegePlacement.findMany({
        where,
        orderBy: [{ passingYear: 'desc' }, { createdAt: 'desc' }]
      }),
      db.affiliatedCollegePlacement.findMany({
        where: { collegeId: cid },
        select: { passingYear: true, department: true }
      })
    ]);

    const summary = summarizePlacements(items);
    const years = [...new Set(allForFacets.map((x) => x.passingYear))].sort((a, b) => b - a);
    const departments = [
      ...new Set(allForFacets.map((x) => x.department.trim()).filter(Boolean))
    ].sort();

    res.json({
      items,
      years,
      departments,
      stats: {
        totalPlacements: summary.totalPlacements,
        uniqueCompanies: summary.uniqueCompanies,
        uniqueDepartments: summary.uniqueDepartments
      }
    });
  })
);

r.post(
  '/placements',
  asyncRoute(async (req, res) => {
    const cid = collegeId(req);
    const data = parsePlacementPayload(req.body);

    const created = await db.affiliatedCollegePlacement.create({
      data: {
        collegeId: cid,
        ...data
      }
    });

    await audit(req.user.id, 'CREATE', 'affiliatedCollegePlacement', created.id, {
      studentName: created.studentName,
      companyName: created.companyName
    });
    res.status(201).json(created);
  })
);

r.patch(
  '/placements/:id',
  asyncRoute(async (req, res) => {
    const cid = collegeId(req);
    const existing = await db.affiliatedCollegePlacement.findFirst({
      where: { id: req.params.id, collegeId: cid }
    });
    if (!existing) fail(404, 'Placement record not found');

    const data = parsePlacementPayload(req.body);
    const updated = await db.affiliatedCollegePlacement.update({
      where: { id: existing.id },
      data
    });

    await audit(req.user.id, 'UPDATE', 'affiliatedCollegePlacement', updated.id);
    res.json(updated);
  })
);

r.delete(
  '/placements/:id',
  asyncRoute(async (req, res) => {
    const cid = collegeId(req);
    const existing = await db.affiliatedCollegePlacement.findFirst({
      where: { id: req.params.id, collegeId: cid }
    });
    if (!existing) fail(404, 'Placement record not found');

    await db.affiliatedCollegePlacement.delete({ where: { id: existing.id } });
    await audit(req.user.id, 'DELETE', 'affiliatedCollegePlacement', existing.id, {
      studentName: existing.studentName
    });
    res.json({ message: 'Placed student record removed' });
  })
);

r.get(
  '/placements/export',
  asyncRoute(async (req, res) => {
    const cid = collegeId(req);
    const where = buildPlacementWhere(req.query, cid);
    const [college, items] = await Promise.all([
      db.affiliatedCollege.findUnique({ where: { id: cid } }),
      db.affiliatedCollegePlacement.findMany({
        where,
        orderBy: [{ passingYear: 'desc' }, { createdAt: 'desc' }]
      })
    ]);

    const label = college?.name ? `${college.name} Placements` : 'Affiliated College Placements';
    await exportPlacementsWorkbook(res, label, items, false);
  })
);

export default r;
