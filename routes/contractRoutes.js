const express = require('express');
const Contract = require('../models/Contract');
const Vessel = require('../models/Vessel');
const Transaction = require('../models/Transaction');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const populateContract = (query) =>
  query
    .populate('vessel', 'name imoNumber vesselType ldt dwt flag buildYear status imageTheme')
    .populate('buyer', 'name companyName email phone location plotNumber')
    .populate('seller', 'name companyName email phone location')
    .populate('broker', 'name companyName email phone licenseNumber');

// GET /api/contracts
router.get('/', protect, async (req, res) => {
  try {
    let filter = {};
    if (req.user.role !== 'admin') {
      filter = {
        $or: [{ buyer: req.user._id }, { seller: req.user._id }, { broker: req.user._id }],
      };
    }
    const contracts = await populateContract(Contract.find(filter)).sort({ createdAt: -1 });
    res.json(contracts);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch contracts' });
  }
});

// PUT /api/contracts/:id/sign — digital sign-off by buyer, seller, or broker
router.put('/:id/sign', protect, async (req, res) => {
  try {
    const contract = await Contract.findById(req.params.id);
    if (!contract) {
      return res.status(404).json({ message: 'Contract not found' });
    }

    const userId = req.user._id.toString();
    const now = new Date();
    let updated = false;

    if (contract.buyer.toString() === userId && !contract.buyerSigned) {
      contract.buyerSigned = true;
      contract.buyerSignedAt = now;
      updated = true;
    }
    if (contract.seller.toString() === userId && !contract.sellerSigned) {
      contract.sellerSigned = true;
      contract.sellerSignedAt = now;
      updated = true;
    }
    if (contract.broker && contract.broker.toString() === userId && !contract.brokerVerified) {
      contract.brokerVerified = true;
      contract.brokerVerifiedAt = now;
      updated = true;
    }

    if (!updated && req.user.role !== 'admin') {
      return res.status(400).json({ message: 'Already signed or not a party to this contract' });
    }

    if (contract.buyerSigned && contract.sellerSigned) {
      contract.milestones.moaSigned = {
        done: true,
        date: now,
        note: 'Executed digitally by both Seller & Alang Yard Buyer',
      };
      if (contract.status === 'Draft') {
        contract.status = 'Active';
      }
    }

    await contract.save();
    const populated = await populateContract(Contract.findById(contract._id));
    res.json(populated);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Failed to sign contract' });
  }
});

// PUT /api/contracts/:id/milestones — advance Alang recycling & beaching stages
router.put('/:id/milestones', protect, async (req, res) => {
  try {
    const { milestoneKey, note } = req.body;
    const validKeys = [
      'gmbClearance',
      'customsNoC',
      'gasFreeCert',
      'beachingCompleted',
      'finalPayout',
    ];

    if (!validKeys.includes(milestoneKey)) {
      return res.status(400).json({ message: 'Invalid milestone key' });
    }

    const contract = await Contract.findById(req.params.id);
    if (!contract) {
      return res.status(404).json({ message: 'Contract not found' });
    }

    const userId = req.user._id.toString();
    const isParty =
      contract.buyer.toString() === userId ||
      contract.seller.toString() === userId ||
      (contract.broker && contract.broker.toString() === userId) ||
      req.user.role === 'admin';

    if (!isParty) {
      return res.status(403).json({ message: 'Not authorized to update contract milestones' });
    }

    const now = new Date();
    contract.milestones[milestoneKey] = {
      done: true,
      date: now,
      note: note || 'Cleared & verified',
    };

    if (['gmbClearance', 'customsNoC', 'gasFreeCert'].includes(milestoneKey) && contract.status !== 'Beached' && contract.status !== 'Completed') {
      contract.status = 'In Progress';
    }

    if (milestoneKey === 'beachingCompleted') {
      contract.status = 'Beached';
      await Vessel.findByIdAndUpdate(contract.vessel, { status: 'Beached' });
    }

    if (milestoneKey === 'finalPayout') {
      contract.status = 'Completed';
      await Vessel.findByIdAndUpdate(contract.vessel, { status: 'Completed' });

      // Automatically ensure brokerage commission transaction is logged if broker exists
      if (contract.broker && contract.brokerageAmount > 0) {
        const existingComm = await Transaction.findOne({
          contract: contract._id,
          type: 'Brokerage Commission',
        });
        if (!existingComm) {
          const txnCount = await Transaction.countDocuments();
          await Transaction.create({
            transactionRef: `TXN-ALG-${String(txnCount + 1001).padStart(4, '0')}`,
            contract: contract._id,
            vessel: contract.vessel,
            payer: contract.seller,
            payee: contract.broker,
            broker: contract.broker,
            type: 'Brokerage Commission',
            amountUsd: contract.brokerageAmount,
            paymentMethod: 'SWIFT Wire',
            status: 'Cleared',
            paidAt: now,
            notes: `Brokerage (${contract.brokerageRate}%) settled on completion of ${contract.contractNumber}`,
          });
        }
      }
    }

    await contract.save();
    const populated = await populateContract(Contract.findById(contract._id));
    res.json(populated);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Failed to update milestone' });
  }
});

// PUT /api/contracts/:id/lc-clause — register Issuing Bank & L/C Reference for auto-split commission
router.put('/:id/lc-clause', protect, async (req, res) => {
  try {
    const contract = await Contract.findById(req.params.id);
    if (!contract) {
      return res.status(404).json({ message: 'Contract not found' });
    }

    const userId = req.user._id.toString();
    const isParty =
      contract.buyer.toString() === userId ||
      contract.seller.toString() === userId ||
      (contract.broker && contract.broker.toString() === userId) ||
      req.user.role === 'admin';

    if (!isParty) {
      return res.status(403).json({ message: 'Not authorized to update Bank L/C instructions' });
    }

    const { escrowBank, lcNumber } = req.body;
    contract.irrevocableLcCommission = {
      ...(contract.irrevocableLcCommission?.toObject?.() || contract.irrevocableLcCommission || {}),
      enabled: true,
      commissionPct: contract.brokerageRate,
      escrowBank: escrowBank || contract.irrevocableLcCommission?.escrowBank || 'State Bank of India (Bhavnagar Trade Finance Desk)',
      lcNumber: lcNumber !== undefined ? String(lcNumber).trim() : contract.irrevocableLcCommission?.lcNumber || '',
    };

    await contract.save();
    const populated = await populateContract(Contract.findById(contract._id));
    res.json(populated);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Failed to update L/C Commission Clause' });
  }
});

module.exports = router;
