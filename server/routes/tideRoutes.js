const express = require('express');
const TideSlot = require('../models/TideSlot');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const populateSlot = (q) =>
  q
    .populate('vessel', 'name imoNumber vesselType ldt draft status')
    .populate('reservedBy', 'name companyName email plotNumber');

// GET /api/tides
router.get('/', async (_req, res) => {
  try {
    const slots = await populateSlot(TideSlot.find()).sort({ beachingDate: 1 });
    res.json(slots);
  } catch (error) {
    res.status(500).json({ message: 'Failed to load Alang Spring-Tide schedule' });
  }
});

// POST /api/tides/:id/reserve
router.post('/:id/reserve', protect, async (req, res) => {
  try {
    const { vesselId, plotNumber, notes } = req.body;
    const slot = await TideSlot.findById(req.params.id);
    if (!slot) return res.status(404).json({ message: 'Tide slot not found' });
    if (slot.status !== 'Open') {
      return res.status(400).json({ message: `This tide window is already ${slot.status}` });
    }

    slot.vessel = vesselId || null;
    slot.plotNumber = plotNumber || req.user.plotNumber || 'Plot No. V-7, Sosiya';
    slot.reservedBy = req.user._id;
    slot.status = 'Reserved';
    slot.notes = notes || `Reserved by ${req.user.companyName}`;
    await slot.save();

    const populated = await populateSlot(TideSlot.findById(slot._id));
    res.json(populated);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Failed to reserve beaching tide slot' });
  }
});

// PUT /api/tides/:id/release
router.put('/:id/release', protect, async (req, res) => {
  try {
    const slot = await TideSlot.findById(req.params.id);
    if (!slot) return res.status(404).json({ message: 'Tide slot not found' });

    const isOwner = slot.reservedBy && slot.reservedBy.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only the reserving party or admin can release this slot' });
    }

    slot.vessel = null;
    slot.reservedBy = null;
    slot.plotNumber = 'Open Alang Plot Slot';
    slot.status = 'Open';
    slot.notes = '';
    await slot.save();

    const populated = await populateSlot(TideSlot.findById(slot._id));
    res.json(populated);
  } catch (error) {
    res.status(400).json({ message: 'Failed to release tide slot' });
  }
});

module.exports = router;
