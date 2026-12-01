const express = require('express');
const Rental = require('../models/Rental');
const Vessel = require('../models/Vessel');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const populateRental = (query) =>
  query
    .populate('vessel', 'name imoNumber vesselType ldt imageTheme currentLocation listingCategory rentalDetails')
    .populate('renter', 'name companyName email phone location')
    .populate('owner', 'name companyName email phone location')
    .populate('broker', 'name companyName email');

// GET /api/rentals — list rental requests relevant to logged-in user (or all for admin)
router.get('/', protect, async (req, res) => {
  try {
    let filter = {};
    if (req.user.role !== 'admin') {
      filter = {
        $or: [{ renter: req.user._id }, { owner: req.user._id }, { broker: req.user._id }],
      };
    }

    const rentals = await populateRental(Rental.find(filter)).sort({ createdAt: -1 });
    res.json(rentals);
  } catch (error) {
    res.status(500).json({ message: 'Failed to load ship rental requests' });
  }
});

// POST /api/rentals — submit a ship rental / charter booking request
router.post('/', protect, async (req, res) => {
  try {
    const {
      vesselId,
      charterType,
      startDate,
      durationDays,
      originPort,
      destinationRoute,
      cargoOrPurpose,
      notes,
    } = req.body;

    const vessel = await Vessel.findById(vesselId);
    if (!vessel) {
      return res.status(404).json({ message: 'Vessel not found' });
    }

    if (!['For Rent', 'Sale & Rent'].includes(vessel.listingCategory) || !vessel.rentalDetails?.dailyRateInr) {
      return res.status(400).json({ message: 'This vessel is not currently listed for rent/charter' });
    }

    if (vessel.owner.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot submit a rental request for your own vessel' });
    }

    const days = Math.max(1, Number(durationDays) || 15);
    const minDays = vessel.rentalDetails.minRentalDays || 1;
    if (days < minDays) {
      return res.status(400).json({
        message: `Minimum charter duration for ${vessel.name} is ${minDays} days`,
      });
    }

    const start = new Date(startDate);
    if (Number.isNaN(start.getTime())) {
      return res.status(400).json({ message: 'Please provide a valid charter start date' });
    }

    const end = new Date(start.getTime() + days * 86400000);
    const dailyRateInr = vessel.rentalDetails.dailyRateInr;
    const totalRentInr = Math.round(dailyRateInr * days);
    const securityDepositInr = vessel.rentalDetails.securityDepositInr || 0;
    const grandTotalInr = totalRentInr + securityDepositInr;

    const count = await Rental.countDocuments();
    const bookingRef = `ASC-RNT-2026-${String(count + 201).padStart(4, '0')}`;

    const rental = await Rental.create({
      bookingRef,
      vessel: vessel._id,
      renter: req.user._id,
      owner: vessel.owner,
      broker: vessel.broker || null,
      charterType: charterType || vessel.rentalDetails.charterType,
      startDate: start,
      durationDays: days,
      endDate: end,
      dailyRateInr,
      totalRentInr,
      securityDepositInr,
      grandTotalInr,
      originPort: originPort || vessel.rentalDetails.homePort || vessel.currentLocation,
      destinationRoute,
      cargoOrPurpose: cargoOrPurpose || 'Coastal Charter Operations',
      notes: notes || '',
      status: 'Pending',
    });

    const populated = await populateRental(Rental.findById(rental._id));
    res.status(201).json(populated);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Failed to create rental request' });
  }
});

// PUT /api/rentals/:id/status — Owner/Broker/Admin approves, activates, completes, or rejects; Renter can cancel
router.put('/:id/status', protect, async (req, res) => {
  try {
    const { status, ownerRemark } = req.body;
    const allowedStatuses = ['Approved', 'Active', 'Completed', 'Rejected', 'Cancelled'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid rental status' });
    }

    const rental = await Rental.findById(req.params.id);
    if (!rental) {
      return res.status(404).json({ message: 'Rental booking not found' });
    }

    const userId = req.user._id.toString();
    const isOwnerOrBroker =
      rental.owner.toString() === userId ||
      (rental.broker && rental.broker.toString() === userId) ||
      req.user.role === 'admin';
    const isRenter = rental.renter.toString() === userId;

    if (status === 'Cancelled') {
      if (!isRenter && !isOwnerOrBroker) {
        return res.status(403).json({ message: 'Not authorized to cancel this booking' });
      }
    } else if (!isOwnerOrBroker) {
      return res.status(403).json({ message: 'Only the ship owner, broker, or admin can update charter status' });
    }

    rental.status = status;
    if (ownerRemark) rental.ownerRemark = ownerRemark;
    await rental.save();

    const populated = await populateRental(Rental.findById(rental._id));
    res.json(populated);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Failed to update rental status' });
  }
});

module.exports = router;
