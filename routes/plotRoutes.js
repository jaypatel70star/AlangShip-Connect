const express = require('express');
const AlangPlot = require('../models/AlangPlot');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/plots
router.get('/', async (_req, res) => {
  try {
    const plots = await AlangPlot.find()
      .populate('currentVessel', 'name imoNumber vesselType ldt status askingPricePerLdt')
      .sort({ zone: 1, plotNumber: 1 });
    res.json(plots);
  } catch (error) {
    res.status(500).json({ message: 'Failed to load Alang-Sosiya plot directory' });
  }
});

// PUT /api/plots/:id — update occupancy or assign vessel
router.put('/:id', protect, async (req, res) => {
  try {
    const { occupancyStatus, currentVessel, hkcCertified, gmbPermitStatus } = req.body;
    const plot = await AlangPlot.findById(req.params.id);
    if (!plot) return res.status(404).json({ message: 'Alang plot not found' });

    if (occupancyStatus) plot.occupancyStatus = occupancyStatus;
    if (currentVessel !== undefined) plot.currentVessel = currentVessel || null;
    if (typeof hkcCertified === 'boolean' && req.user.role === 'admin') plot.hkcCertified = hkcCertified;
    if (gmbPermitStatus && req.user.role === 'admin') plot.gmbPermitStatus = gmbPermitStatus;

    await plot.save();
    const populated = await AlangPlot.findById(plot._id).populate(
      'currentVessel',
      'name imoNumber vesselType ldt status askingPricePerLdt'
    );
    res.json(populated);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Failed to update plot' });
  }
});

module.exports = router;
