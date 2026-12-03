/**
 * ============================================================================
 * PERIYAR UNIVERSITY PLACEMENT PORTAL - AFFILIATED COLLEGE ROUTES
 * ============================================================================
 *
 * Provides endpoints for Affiliated Colleges (`AFFILIATED_COLLEGE`):
 * - GET   /api/college/dashboard - Fetch college info & student placement counts
 * - PATCH /api/college/counts    - Update Total No. of Students & No. of Students Placed
 */

import { Router } from 'express';
import { db, asyncRoute, audit } from '../lib/core.js';
import { collegeId } from '../middleware/auth.js';
import { parseCollegeCounts } from '../lib/affiliated.js';

const r = Router();

r.get(
  '/dashboard',
  asyncRoute(async (req, res) => {
    const cid = collegeId(req);
    const college = await db.affiliatedCollege.findUnique({
      where: { id: cid },
      include: {
        user: { select: { email: true, fullName: true, status: true } }
      }
    });

    res.json({ college });
  })
);

r.patch(
  '/counts',
  asyncRoute(async (req, res) => {
    const cid = collegeId(req);
    const data = parseCollegeCounts(req.body);

    const updated = await db.affiliatedCollege.update({
      where: { id: cid },
      data,
      include: {
        user: { select: { email: true, fullName: true, status: true } }
      }
    });

    await audit(req.user.id, 'UPDATE', 'affiliatedCollegeCounts', cid, data);
    res.json({
      message: 'Student placement counts saved successfully',
      college: updated
    });
  })
);

export default r;
