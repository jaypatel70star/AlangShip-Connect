const express = require('express');
const jwt = require('jsonwebtoken');
const Vessel = require('../models/Vessel');
const User = require('../models/User');
const NcndAgreement = require('../models/NcndAgreement');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

const resolveOptionalUser = async (req) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'alangship_connect_super_secret_key_2026');
    return await User.findById(decoded.id).select('-password');
  } catch {
    return null;
  }
};

const maskImo = (imo = '') => imo.replace(/\d{4}$/, '****');

const serializeVesselWithPrivacy = (vesselDoc, reqUser, ncndMap = new Map()) => {
  const obj = typeof vesselDoc.toObject === 'function' ? vesselDoc.toObject() : { ...vesselDoc };
  const ownerId = (obj.owner?._id || obj.owner || '').toString();
  const brokerId = (obj.broker?._id || obj.broker || '').toString();
  const uid = reqUser?._id?.toString();
  const ncnd = ncndMap.get(obj._id.toString());

  const isPrivileged =
    Boolean(reqUser) &&
    (reqUser.role === 'admin' || ownerId === uid || (brokerId && brokerId === uid));
  const isUnlocked = Boolean(isPrivileged || ncnd);

  obj.isDossierUnlocked = isUnlocked;
  obj.ncndReference = ncnd?.referenceCode || (isPrivileged ? 'DIRECT-PARTY-ACCESS' : '');

  if (!isUnlocked) {
    obj.imoNumber = maskImo(obj.imoNumber);
    if (obj.owner && typeof obj.owner === 'object') {
      obj.owner = {
        _id: obj.owner._id,
        companyName: 'Protected Shipowner Desk (Sign NCND)',
        name: 'Identity Masked',
        location: obj.owner.location || 'Verified Registry',
      };
    }
    if (obj.broker && typeof obj.broker === 'object') {
      obj.broker = {
        _id: obj.broker._id,
        companyName: 'Protected Maritime Desk (Sign NCND)',
        name: 'Broker Identity Masked',
      };
    }
  }
  return obj;
};

// GET /api/vessels — explore & filter marketplace vessels
router.get('/', async (req, res) => {
  try {
    const {
      search,
      vesselType,
      listingCategory,
      charterType,
      status,
      minLdt,
      maxLdt,
      maxPrice,
      greenOnly,
      sort,
    } = req.query;
    const filter = {};

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { imoNumber: { $regex: search, $options: 'i' } },
        { currentLocation: { $regex: search, $options: 'i' } },
        { flag: { $regex: search, $options: 'i' } },
      ];
    }

    if (listingCategory === 'For Sale') {
      filter.listingCategory = { $in: ['For Sale', 'Sale & Rent'] };
    } else if (listingCategory === 'For Rent') {
      filter.listingCategory = { $in: ['For Rent', 'Sale & Rent'] };
    }

    if (charterType && charterType !== 'All') {
      filter['rentalDetails.charterType'] = charterType;
    }

    if (vesselType && vesselType !== 'All') {
      filter.vesselType = vesselType;
    }

    if (status && status !== 'All') {
      filter.status = status;
    }

    if (minLdt || maxLdt) {
      filter.ldt = {};
      if (minLdt) filter.ldt.$gte = Number(minLdt);
      if (maxLdt) filter.ldt.$lte = Number(maxLdt);
    }

    if (maxPrice) {
      filter.askingPricePerLdt = { $lte: Number(maxPrice) };
    }

    if (greenOnly === 'true') {
      filter.greenPassport = true;
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'ldt_desc') sortObj = { ldt: -1 };
    else if (sort === 'ldt_asc') sortObj = { ldt: 1 };
    else if (sort === 'price_asc') sortObj = { askingPricePerLdt: 1 };
    else if (sort === 'price_desc') sortObj = { askingPricePerLdt: -1 };
    else if (sort === 'rent_asc') sortObj = { 'rentalDetails.dailyRateInr': 1 };
    else if (sort === 'rent_desc') sortObj = { 'rentalDetails.dailyRateInr': -1 };

    const reqUser = await resolveOptionalUser(req);
    const ncndMap = new Map();
    if (reqUser) {
      const agreements = await NcndAgreement.find({ user: reqUser._id });
      agreements.forEach((a) => ncndMap.set(a.vessel.toString(), a));
    }

    const vessels = await Vessel.find(filter)
      .populate('owner', 'name companyName email location')
      .populate('broker', 'name companyName email licenseNumber')
      .sort(sortObj);

    res.json(vessels.map((v) => serializeVesselWithPrivacy(v, reqUser, ncndMap)));
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to fetch vessels' });
  }
});

// GET /api/vessels/:id
router.get('/:id', async (req, res) => {
  try {
    const reqUser = await resolveOptionalUser(req);
    const vessel = await Vessel.findByIdAndUpdate(
      req.params.id,
      { $inc: { viewsCount: 1 } },
      { new: true }
    )
      .populate('owner', 'name companyName email phone location')
      .populate('broker', 'name companyName email phone licenseNumber');

    if (!vessel) {
      return res.status(404).json({ message: 'Vessel not found' });
    }

    const ncndMap = new Map();
    if (reqUser) {
      const ncnd = await NcndAgreement.findOne({ user: reqUser._id, vessel: vessel._id });
      if (ncnd) ncndMap.set(vessel._id.toString(), ncnd);
    }

    res.json(serializeVesselWithPrivacy(vessel, reqUser, ncndMap));
  } catch (error) {
    res.status(500).json({ message: 'Invalid vessel ID or server error' });
  }
});

// POST /api/vessels/:id/unlock-dossier — sign 1-click Digital NCND to unlock IMO & Seller contact
router.post('/:id/unlock-dossier', protect, async (req, res) => {
  try {
    const vessel = await Vessel.findById(req.params.id)
      .populate('owner', 'name companyName email phone location')
      .populate('broker', 'name companyName email phone licenseNumber');

    if (!vessel) {
      return res.status(404).json({ message: 'Vessel not found' });
    }

    if (!req.user.isVerified && req.user.role !== 'admin') {
      return res.status(403).json({
        message: 'Your yard or broker account must be KYC-verified before unlocking full vessel identities.',
      });
    }

    let ncnd = await NcndAgreement.findOne({ user: req.user._id, vessel: vessel._id });
    if (!ncnd) {
      const count = await NcndAgreement.countDocuments();
      ncnd = await NcndAgreement.create({
        referenceCode: `ASC-NCND-2026-${String(count + 1001).padStart(4, '0')}`,
        user: req.user._id,
        vessel: vessel._id,
        signerName: req.user.name,
        companyName: req.user.companyName,
        role: req.user.role,
        commissionRatePct: 1.5,
        nonCircumventionMonths: 12,
      });
    }

    const ncndMap = new Map([[vessel._id.toString(), ncnd]]);
    res.json({
      vessel: serializeVesselWithPrivacy(vessel, req.user, ncndMap),
      ncnd,
    });
  } catch (error) {
    res.status(400).json({ message: error.message || 'Failed to record NCND agreement' });
  }
});

// POST /api/vessels — Owner, Broker, or Admin lists a ship for sale
router.post('/', protect, authorize('owner', 'broker', 'admin'), async (req, res) => {
  try {
    const typeThemeMap = {
      'Bulk Carrier': 'bulk',
      'Oil Tanker': 'tanker',
      'Container Ship': 'container',
      'General Cargo': 'cargo',
      'Ro-Ro / Car Carrier': 'roro',
      'LPG / LNG Carrier': 'gas',
      'Offshore Supply': 'offshore',
    };

    const vesselData = {
      ...req.body,
      imageTheme: typeThemeMap[req.body.vesselType] || 'bulk',
      owner: req.user.role === 'broker' && req.body.owner ? req.body.owner : req.user._id,
      broker: req.user.role === 'broker' ? req.user._id : req.body.broker || null,
    };

    const existingImo = await Vessel.findOne({ imoNumber: vesselData.imoNumber?.trim() });
    if (existingImo) {
      return res.status(400).json({ message: 'A vessel with this IMO Number is already listed' });
    }

    const vessel = await Vessel.create(vesselData);
    const populated = await Vessel.findById(vessel._id)
      .populate('owner', 'name companyName email location')
      .populate('broker', 'name companyName email licenseNumber');

    res.status(201).json(populated);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Failed to create vessel listing' });
  }
});

// PUT /api/vessels/:id — Update vessel listing
router.put('/:id', protect, async (req, res) => {
  try {
    const vessel = await Vessel.findById(req.params.id);
    if (!vessel) {
      return res.status(404).json({ message: 'Vessel not found' });
    }

    const isOwner = vessel.owner.toString() === req.user._id.toString();
    const isBroker = vessel.broker && vessel.broker.toString() === req.user._id.toString();
    if (!isOwner && !isBroker && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to update this vessel' });
    }

    Object.assign(vessel, req.body);
    await vessel.save();
    res.json(vessel);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Failed to update vessel' });
  }
});

// DELETE /api/vessels/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const vessel = await Vessel.findById(req.params.id);
    if (!vessel) {
      return res.status(404).json({ message: 'Vessel not found' });
    }

    const isOwner = vessel.owner.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only the listing owner or admin can remove this vessel' });
    }

    await vessel.deleteOne();
    res.json({ message: 'Vessel listing removed' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete vessel' });
  }
});

module.exports = router;
