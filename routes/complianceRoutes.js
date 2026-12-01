const express = require('express');
const ComplianceRecord = require('../models/ComplianceRecord');
const Vessel = require('../models/Vessel');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const CERT_KEYS = [
  'ihmPartOne',
  'gasFreeHotWork',
  'gmbPlotNoc',
  'customsArrivalNoc',
  'gpcbEnvironmentNoc',
  'asbestosFreeCert',
  'sludgeDisposalPlan',
];

// GET /api/compliance
router.get('/', async (_req, res) => {
  try {
    const records = await ComplianceRecord.find()
      .populate('vessel', 'name imoNumber vesselType ldt greenPassport status')
      .sort({ readinessScore: -1 });
    res.json(records);
  } catch (error) {
    res.status(500).json({ message: 'Failed to load compliance records' });
  }
});

// GET /api/compliance/vessel/:vesselId — get or initialize compliance record
router.get('/vessel/:vesselId', async (req, res) => {
  try {
    const vessel = await Vessel.findById(req.params.vesselId);
    if (!vessel) return res.status(404).json({ message: 'Vessel not found' });

    let record = await ComplianceRecord.findOne({ vessel: vessel._id }).populate(
      'vessel',
      'name imoNumber vesselType ldt greenPassport status'
    );

    if (!record) {
      record = await ComplianceRecord.create({
        vessel: vessel._id,
        ihmPartOne: {
          verified: Boolean(vessel.greenPassport),
          certNumber: vessel.greenPassport ? `IHM-${vessel.imoNumber.replace(/\D/g, '')}` : '',
          verifiedBy: vessel.greenPassport ? 'Class NK / Lloyd Register' : '',
          verifiedAt: vessel.greenPassport ? new Date() : null,
        },
        gasFreeHotWork: {
          verified: vessel.condition === 'Gas Free for Hot Work',
          certNumber: vessel.condition === 'Gas Free for Hot Work' ? 'GFC-ALG-2026' : '',
          verifiedBy: vessel.condition === 'Gas Free for Hot Work' ? 'PESO Approved Chemist' : '',
          verifiedAt: vessel.condition === 'Gas Free for Hot Work' ? new Date() : null,
        },
      });
      record = await ComplianceRecord.findById(record._id).populate(
        'vessel',
        'name imoNumber vesselType ldt greenPassport status'
      );
    }

    res.json(record);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch vessel compliance vault' });
  }
});

// PUT /api/compliance/vessel/:vesselId — verify or update a compliance item
router.put('/vessel/:vesselId', protect, async (req, res) => {
  try {
    const { certKey, verified, certNumber, notes } = req.body;
    if (!CERT_KEYS.includes(certKey)) {
      return res.status(400).json({ message: 'Invalid compliance certificate key' });
    }

    let record = await ComplianceRecord.findOne({ vessel: req.params.vesselId });
    if (!record) {
      record = new ComplianceRecord({ vessel: req.params.vesselId });
    }

    const isVerified = Boolean(verified);
    record[certKey] = {
      verified: isVerified,
      certNumber: certNumber || record[certKey]?.certNumber || `CERT-${Date.now().toString().slice(-6)}`,
      verifiedBy: isVerified ? `${req.user.name} (${req.user.companyName})` : '',
      verifiedAt: isVerified ? new Date() : null,
      notes: notes || record[certKey]?.notes || '',
    };

    await record.save();
    const populated = await ComplianceRecord.findById(record._id).populate(
      'vessel',
      'name imoNumber vesselType ldt greenPassport status'
    );
    res.json(populated);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Failed to update compliance record' });
  }
});

module.exports = router;
