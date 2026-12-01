const express = require('express');
const ScrapListing = require('../models/ScrapListing');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/scrap
router.get('/', async (req, res) => {
  try {
    const { category, search, status } = req.query;
    const filter = {};
    if (category && category !== 'All') filter.category = category;
    if (status && status !== 'All') filter.status = status;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { sourceVesselName: { $regex: search, $options: 'i' } },
        { alangPlotNumber: { $regex: search, $options: 'i' } },
      ];
    }

    const items = await ScrapListing.find(filter)
      .populate('seller', 'name companyName phone plotNumber')
      .populate('sourceVessel', 'name imoNumber')
      .sort({ createdAt: -1 });
    res.json(items);
  } catch (error) {
    res.status(500).json({ message: 'Failed to load recovered steel & equipment listings' });
  }
});

// POST /api/scrap — list recovered steel or marine machinery
router.post('/', protect, async (req, res) => {
  try {
    const item = await ScrapListing.create({
      ...req.body,
      seller: req.user._id,
      alangPlotNumber: req.body.alangPlotNumber || req.user.plotNumber || 'Plot No. 84, Alang',
    });
    const populated = await ScrapListing.findById(item._id).populate(
      'seller',
      'name companyName phone plotNumber'
    );
    res.status(201).json(populated);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Failed to publish scrap listing' });
  }
});

// POST /api/scrap/:id/inquire — industrial buyer inquiry
router.post('/:id/inquire', protect, async (req, res) => {
  try {
    const { offerPriceInr, message } = req.body;
    const item = await ScrapListing.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Listing not found' });

    item.inquiries.push({
      buyer: req.user._id,
      buyerName: req.user.name,
      companyName: req.user.companyName,
      offerPriceInr: Number(offerPriceInr) || item.priceInr,
      message: message || 'Interested in purchasing this lot.',
    });
    await item.save();

    const populated = await ScrapListing.findById(item._id).populate(
      'seller',
      'name companyName phone plotNumber'
    );
    res.json(populated);
  } catch (error) {
    res.status(400).json({ message: 'Failed to submit purchase inquiry' });
  }
});

// PUT /api/scrap/:id/status
router.put('/:id/status', protect, async (req, res) => {
  try {
    const { status } = req.body;
    const item = await ScrapListing.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Listing not found' });
    if (item.seller.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to update this listing' });
    }
    item.status = status;
    await item.save();
    const populated = await ScrapListing.findById(item._id).populate(
      'seller',
      'name companyName phone plotNumber'
    );
    res.json(populated);
  } catch (error) {
    res.status(400).json({ message: 'Failed to update status' });
  }
});

module.exports = router;
