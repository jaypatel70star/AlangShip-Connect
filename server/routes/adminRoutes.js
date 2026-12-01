const express = require('express');
const User = require('../models/User');
const Vessel = require('../models/Vessel');
const Contract = require('../models/Contract');
const Rental = require('../models/Rental');
const Transaction = require('../models/Transaction');
const TideSlot = require('../models/TideSlot');
const AlangPlot = require('../models/AlangPlot');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorize('admin'));

// GET /api/admin/overview
router.get('/overview', async (_req, res) => {
  try {
    const [users, vessels, contracts, rentals, transactions, tideSlots, plots] = await Promise.all([
      User.find().select('-password').sort({ createdAt: -1 }),
      Vessel.find().populate('owner', 'name companyName').sort({ createdAt: -1 }),
      Contract.find().populate('vessel', 'name imoNumber').sort({ createdAt: -1 }),
      Rental.find().populate('vessel', 'name').sort({ createdAt: -1 }),
      Transaction.find().sort({ createdAt: -1 }),
      TideSlot.find().sort({ beachingDate: 1 }),
      AlangPlot.find().sort({ zone: 1, plotNumber: 1 }),
    ]);

    const totalContractVolumeInr = contracts.reduce((s, c) => s + (c.totalContractValue || 0), 0);
    const totalRentalVolumeInr = rentals.reduce((s, r) => s + (r.totalRentInr || 0), 0);

    res.json({
      metrics: {
        usersCount: users.length,
        verifiedUsers: users.filter((u) => u.isVerified).length,
        vesselsCount: vessels.length,
        contractsCount: contracts.length,
        rentalsCount: rentals.length,
        transactionsCount: transactions.length,
        reservedTides: tideSlots.filter((t) => t.status === 'Reserved').length,
        occupiedPlots: plots.filter((p) => p.occupancyStatus === 'Occupied').length,
        totalContractVolumeInr,
        totalRentalVolumeInr,
      },
      users,
      vessels,
      plots,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load admin control overview' });
  }
});

// PUT /api/admin/users/:id/verify
router.put('/users/:id/verify', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (typeof req.body.isVerified === 'boolean') user.isVerified = req.body.isVerified;
    else user.isVerified = !user.isVerified;

    if (req.body.role && ['owner', 'buyer', 'broker', 'admin'].includes(req.body.role)) {
      user.role = req.body.role;
    }

    await user.save();
    res.json(user);
  } catch (error) {
    res.status(400).json({ message: 'Failed to update user verification' });
  }
});

// PUT /api/admin/vessels/:id
router.put('/vessels/:id', async (req, res) => {
  try {
    const vessel = await Vessel.findById(req.params.id);
    if (!vessel) return res.status(404).json({ message: 'Vessel not found' });

    if (req.body.status) vessel.status = req.body.status;
    if (typeof req.body.greenPassport === 'boolean') vessel.greenPassport = req.body.greenPassport;

    await vessel.save();
    const populated = await Vessel.findById(vessel._id).populate('owner', 'name companyName');
    res.json(populated);
  } catch (error) {
    res.status(400).json({ message: 'Failed to moderate vessel listing' });
  }
});

// DELETE /api/admin/vessels/:id
router.delete('/vessels/:id', async (req, res) => {
  try {
    const vessel = await Vessel.findByIdAndDelete(req.params.id);
    if (!vessel) return res.status(404).json({ message: 'Vessel not found' });
    res.json({ message: 'Vessel deleted by admin', id: req.params.id });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete vessel' });
  }
});

module.exports = router;
