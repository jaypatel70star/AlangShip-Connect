const express = require('express');
const Transaction = require('../models/Transaction');
const Contract = require('../models/Contract');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const populateTxn = (query) =>
  query
    .populate('contract', 'contractNumber agreedPricePerLdt ldt totalContractValue brokerageRate brokerageAmount alangPlotNumber')
    .populate('vessel', 'name imoNumber vesselType ldt')
    .populate('payer', 'name companyName role')
    .populate('payee', 'name companyName role')
    .populate('broker', 'name companyName role');

// GET /api/transactions
router.get('/', protect, async (req, res) => {
  try {
    let filter = {};
    if (req.user.role !== 'admin') {
      filter = {
        $or: [{ payer: req.user._id }, { payee: req.user._id }, { broker: req.user._id }],
      };
    }

    const transactions = await populateTxn(Transaction.find(filter)).sort({ createdAt: -1 });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: 'Failed to load transactions' });
  }
});

// POST /api/transactions — record a new contract payment or brokerage disbursement
router.post('/', protect, async (req, res) => {
  try {
    const { contractId, type, amountUsd, paymentMethod, notes } = req.body;
    const contract = await Contract.findById(contractId);
    if (!contract) {
      return res.status(404).json({ message: 'Contract not found' });
    }

    const isCommission = type === 'Brokerage Commission';
    const txnCount = await Transaction.countDocuments();

    const txn = await Transaction.create({
      transactionRef: `TXN-ALG-${String(txnCount + 1001).padStart(4, '0')}`,
      contract: contract._id,
      vessel: contract.vessel,
      payer: contract.buyer,
      payee: isCommission && contract.broker ? contract.broker : contract.seller,
      broker: contract.broker,
      type,
      amountUsd: Number(amountUsd),
      paymentMethod: paymentMethod || 'Irrevocable L/C',
      status: 'Processing',
      notes: notes || '',
    });

    const populated = await populateTxn(Transaction.findById(txn._id));
    res.status(201).json(populated);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Failed to record transaction' });
  }
});

// PUT /api/transactions/:id/status — mark transaction Cleared / Processing
router.put('/:id/status', protect, async (req, res) => {
  try {
    const { status } = req.body;
    const txn = await Transaction.findById(req.params.id);
    if (!txn) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    txn.status = status;
    if (status === 'Cleared') {
      txn.paidAt = new Date();
    }
    await txn.save();

    const populated = await populateTxn(Transaction.findById(txn._id));
    res.json(populated);
  } catch (error) {
    res.status(400).json({ message: 'Failed to update transaction status' });
  }
});

module.exports = router;
