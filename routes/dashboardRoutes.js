const express = require('express');
const Vessel = require('../models/Vessel');
const Offer = require('../models/Offer');
const Contract = require('../models/Contract');
const Transaction = require('../models/Transaction');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/dashboard/public-stats — live market telemetry for Landing Page
router.get('/public-stats', async (_req, res) => {
  try {
    const [totalVessels, availableVessels, activeContracts, vessels] = await Promise.all([
      Vessel.countDocuments(),
      Vessel.countDocuments({ status: { $in: ['Available', 'Under Negotiation'] } }),
      Contract.countDocuments(),
      Vessel.find().select('vesselType ldt askingPricePerLdt greenPassport status'),
    ]);

    const totalLdtListed = vessels.reduce((sum, v) => sum + (v.ldt || 0), 0);
    const avgPricePerLdt = vessels.length
      ? Math.round(vessels.reduce((sum, v) => sum + (v.askingPricePerLdt || 0), 0) / vessels.length)
      : 44500;

    // Group average $/LDT by vessel type for live Alang market ticker
    const typeBuckets = {};
    vessels.forEach((v) => {
      if (!typeBuckets[v.vesselType]) typeBuckets[v.vesselType] = [];
      typeBuckets[v.vesselType].push(v.askingPricePerLdt);
    });

    const marketRates = Object.entries(typeBuckets).map(([type, prices]) => ({
      type,
      avgPricePerLdt: Math.round(prices.reduce((a, b) => a + b, 0) / prices.length),
      count: prices.length,
    }));

    res.json({
      totalVessels,
      availableVessels,
      activeContracts,
      totalLdtListed,
      avgPricePerLdt,
      marketRates,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch market stats' });
  }
});

// GET /api/dashboard/overview — authenticated role-aware dashboard stats
router.get('/overview', protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const isAdmin = req.user.role === 'admin';

    const vesselFilter = isAdmin
      ? {}
      : req.user.role === 'owner'
      ? { owner: userId }
      : req.user.role === 'broker'
      ? { $or: [{ broker: userId }, { owner: userId }] }
      : {};

    const partyFilter = isAdmin
      ? {}
      : { $or: [{ buyer: userId }, { seller: userId }, { broker: userId }] };

    const [myVessels, myOffers, myContracts, myTransactions] = await Promise.all([
      Vessel.find(vesselFilter).sort({ createdAt: -1 }).limit(6),
      Offer.find(partyFilter)
        .populate('vessel', 'name imoNumber ldt vesselType')
        .sort({ updatedAt: -1 })
        .limit(6),
      Contract.find(partyFilter)
        .populate('vessel', 'name imoNumber ldt')
        .sort({ updatedAt: -1 })
        .limit(6),
      Transaction.find(
        isAdmin ? {} : { $or: [{ payer: userId }, { payee: userId }, { broker: userId }] }
      )
        .populate('vessel', 'name')
        .sort({ createdAt: -1 })
        .limit(8),
    ]);

    const totalDealVolumeUsd = myContracts.reduce((sum, c) => sum + (c.totalContractValue || 0), 0);
    const totalBrokerageUsd = myContracts.reduce((sum, c) => sum + (c.brokerageAmount || 0), 0);
    const clearedPaymentsUsd = myTransactions
      .filter((t) => t.status === 'Cleared')
      .reduce((sum, t) => sum + (t.amountUsd || 0), 0);

    res.json({
      counts: {
        vessels: myVessels.length,
        activeNegotiations: myOffers.filter((o) => ['Pending', 'Countered'].includes(o.status)).length,
        contracts: myContracts.length,
        transactions: myTransactions.length,
      },
      financials: {
        totalDealVolumeUsd,
        totalBrokerageUsd,
        clearedPaymentsUsd,
      },
      recentVessels: myVessels,
      recentOffers: myOffers,
      recentContracts: myContracts,
      recentTransactions: myTransactions,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load dashboard overview' });
  }
});

module.exports = router;
