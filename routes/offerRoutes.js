const express = require('express');
const Offer = require('../models/Offer');
const Vessel = require('../models/Vessel');
const Contract = require('../models/Contract');
const Transaction = require('../models/Transaction');
const NcndAgreement = require('../models/NcndAgreement');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const populateOffer = (query) =>
  query
    .populate('vessel', 'name imoNumber vesselType ldt askingPricePerLdt totalAskingPrice status currentLocation imageTheme')
    .populate('buyer', 'name companyName email location plotNumber')
    .populate('seller', 'name companyName email location')
    .populate('broker', 'name companyName email licenseNumber');

// GET /api/offers — list offers relevant to logged-in user (or all for admin)
router.get('/', protect, async (req, res) => {
  try {
    let filter = {};
    if (req.user.role !== 'admin') {
      filter = {
        $or: [{ buyer: req.user._id }, { seller: req.user._id }, { broker: req.user._id }],
      };
    }

    const offers = await populateOffer(Offer.find(filter)).sort({ updatedAt: -1 });
    res.json(offers);
  } catch (error) {
    res.status(500).json({ message: 'Failed to load offers' });
  }
});

// POST /api/offers — submit an initial purchase offer on a vessel
router.post('/', protect, async (req, res) => {
  try {
    const {
      vesselId,
      offerPricePerLdt,
      brokerageRate = 1.5,
      alangPlotNumber,
      paymentTerms,
      proposedBeachingTide,
      message,
      ncndAccepted = true,
    } = req.body;

    if (!ncndAccepted) {
      return res.status(400).json({
        message: 'Digital NCND & Brokerage Fee Protection acceptance is mandatory before submitting an offer.',
      });
    }

    const vessel = await Vessel.findById(vesselId);
    if (!vessel) {
      return res.status(404).json({ message: 'Vessel not found' });
    }

    if (['Contracted', 'Beached', 'Completed'].includes(vessel.status)) {
      return res.status(400).json({ message: `Vessel is already ${vessel.status} and closed for new offers` });
    }

    if (vessel.owner.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot submit a purchase offer on your own vessel' });
    }

    const rate = Number(brokerageRate) || 1.5;

    // Ensure binding NCND record exists for buyer + vessel
    let ncnd = await NcndAgreement.findOne({ user: req.user._id, vessel: vessel._id });
    if (!ncnd) {
      const ncndCount = await NcndAgreement.countDocuments();
      ncnd = await NcndAgreement.create({
        referenceCode: `ASC-NCND-2026-${String(ncndCount + 1001).padStart(4, '0')}`,
        user: req.user._id,
        vessel: vessel._id,
        signerName: req.user.name,
        companyName: req.user.companyName,
        role: req.user.role,
        commissionRatePct: rate,
        nonCircumventionMonths: 12,
      });
    }
    const price = Number(offerPricePerLdt);
    const totalOfferAmount = Math.round(vessel.ldt * price);
    const brokerageAmount = Math.round((totalOfferAmount * rate) / 100);

    const offer = await Offer.create({
      vessel: vessel._id,
      buyer: req.user._id,
      seller: vessel.owner,
      broker: vessel.broker || (req.user.role === 'broker' ? req.user._id : null),
      offerPricePerLdt: price,
      totalOfferAmount,
      brokerageRate: rate,
      brokerageAmount,
      alangPlotNumber: alangPlotNumber || req.user.plotNumber || 'Plot 18, Alang-Sosiya',
      paymentTerms: paymentTerms || '100% Irrevocable L/C at Sight',
      proposedBeachingTide: proposedBeachingTide || 'Next Spring Tide Window',
      ncndAccepted: true,
      ncndReference: ncnd.referenceCode,
      status: 'Pending',
      lastActionBy: req.user._id,
      negotiationHistory: [
        {
          senderId: req.user._id,
          senderName: `${req.user.name} (${req.user.companyName})`,
          senderRole: req.user.role,
          action: 'Offer',
          pricePerLdt: price,
          totalAmount: totalOfferAmount,
          message: message || `Submitted purchase offer at ₹${price.toLocaleString('en-IN')}/LDT for ${vessel.name}.`,
        },
      ],
    });

    if (vessel.status === 'Available') {
      vessel.status = 'Under Negotiation';
      await vessel.save();
    }

    const populated = await populateOffer(Offer.findById(offer._id));
    const io = req.app.get('io');
    if (io) {
      io.emit('offer:created', populated);
    }
    res.status(201).json(populated);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Failed to submit offer' });
  }
});

// PUT /api/offers/:id/counter — send a counter-offer
router.put('/:id/counter', protect, async (req, res) => {
  try {
    const { pricePerLdt, message } = req.body;
    const offer = await Offer.findById(req.params.id).populate('vessel');
    if (!offer) {
      return res.status(404).json({ message: 'Offer not found' });
    }

    const isParty =
      offer.buyer.toString() === req.user._id.toString() ||
      offer.seller.toString() === req.user._id.toString() ||
      (offer.broker && offer.broker.toString() === req.user._id.toString()) ||
      req.user.role === 'admin';

    if (!isParty) {
      return res.status(403).json({ message: 'Not authorized to negotiate on this offer' });
    }

    if (['Accepted', 'Rejected', 'Withdrawn'].includes(offer.status)) {
      return res.status(400).json({ message: `Cannot counter an offer that is ${offer.status}` });
    }

    const newPrice = Number(pricePerLdt);
    const totalAmount = Math.round(offer.vessel.ldt * newPrice);
    const brokerageAmount = Math.round((totalAmount * offer.brokerageRate) / 100);

    offer.offerPricePerLdt = newPrice;
    offer.totalOfferAmount = totalAmount;
    offer.brokerageAmount = brokerageAmount;
    offer.status = 'Countered';
    offer.lastActionBy = req.user._id;
    offer.negotiationHistory.push({
      senderId: req.user._id,
      senderName: `${req.user.name} (${req.user.companyName})`,
      senderRole: req.user.role,
      action: 'Counter',
      pricePerLdt: newPrice,
      totalAmount,
      message: message || `Countered at ₹${newPrice.toLocaleString('en-IN')}/LDT.`,
    });

    await offer.save();
    const populated = await populateOffer(Offer.findById(offer._id));
    const io = req.app.get('io');
    if (io) {
      io.to(offer._id.toString()).emit('offer:updated', populated);
      io.emit('offer:list_refresh', populated);
    }
    res.json(populated);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Failed to submit counter-offer' });
  }
});

// PUT /api/offers/:id/accept — accept offer & auto-generate MoA Contract
router.put('/:id/accept', protect, async (req, res) => {
  try {
    const offer = await Offer.findById(req.params.id).populate('vessel');
    if (!offer) {
      return res.status(404).json({ message: 'Offer not found' });
    }

    const isSellerOrBroker =
      offer.seller.toString() === req.user._id.toString() ||
      (offer.broker && offer.broker.toString() === req.user._id.toString()) ||
      offer.buyer.toString() === req.user._id.toString() ||
      req.user.role === 'admin';

    if (!isSellerOrBroker) {
      return res.status(403).json({ message: 'Not authorized to accept this offer' });
    }

    if (['Accepted', 'Rejected', 'Withdrawn'].includes(offer.status)) {
      return res.status(400).json({ message: `Offer is already ${offer.status}` });
    }

    offer.status = 'Accepted';
    offer.lastActionBy = req.user._id;
    offer.negotiationHistory.push({
      senderId: req.user._id,
      senderName: `${req.user.name} (${req.user.companyName})`,
      senderRole: req.user.role,
      action: 'Accept',
      pricePerLdt: offer.offerPricePerLdt,
      totalAmount: offer.totalOfferAmount,
      message: req.body?.message || 'Deal terms accepted! Memorandum of Agreement (MoA) generated.',
    });
    await offer.save();

    // Reject other open offers for the same vessel
    await Offer.updateMany(
      { vessel: offer.vessel._id, _id: { $ne: offer._id }, status: { $in: ['Pending', 'Countered'] } },
      { $set: { status: 'Rejected' } }
    );

    // Mark vessel as Contracted
    await Vessel.findByIdAndUpdate(offer.vessel._id, { status: 'Contracted' });

    // Generate unique MoA contract number
    const count = await Contract.countDocuments();
    const contractNumber = `ASC-MOA-2026-${String(count + 101).padStart(4, '0')}`;

    const contract = await Contract.create({
      contractNumber,
      offer: offer._id,
      vessel: offer.vessel._id,
      buyer: offer.buyer,
      seller: offer.seller,
      broker: offer.broker,
      agreedPricePerLdt: offer.offerPricePerLdt,
      ldt: offer.vessel.ldt,
      totalContractValue: offer.totalOfferAmount,
      brokerageRate: offer.brokerageRate,
      brokerageAmount: offer.brokerageAmount,
      alangPlotNumber: offer.alangPlotNumber,
      paymentTerms: offer.paymentTerms,
      irrevocableLcCommission: {
        enabled: true,
        commissionPct: offer.brokerageRate,
        escrowBank: 'State Bank of India (Bhavnagar Trade Finance Desk)',
        splitInstructionCode: 'SWIFT MT700 — IRREVOCABLE COMMISSION SPLIT',
      },
      status: 'Draft',
    });

    // Create initial Earnest Deposit (10%) pending transaction
    const txnCount = await Transaction.countDocuments();
    const depositUsd = Math.round(offer.totalOfferAmount * 0.1);
    await Transaction.create({
      transactionRef: `TXN-ALG-${String(txnCount + 1001).padStart(4, '0')}`,
      contract: contract._id,
      vessel: offer.vessel._id,
      payer: offer.buyer,
      payee: offer.seller,
      broker: offer.broker,
      type: 'Earnest Deposit (10%)',
      amountUsd: depositUsd,
      paymentMethod: 'Escrow',
      status: 'Pending',
      notes: `Auto-scheduled 10% MoA earnest deposit for ${contractNumber}`,
    });

    const populatedOffer = await populateOffer(Offer.findById(offer._id));
    const io = req.app.get('io');
    if (io) {
      io.to(offer._id.toString()).emit('offer:updated', populatedOffer);
      io.emit('offer:list_refresh', populatedOffer);
    }
    res.json({ offer: populatedOffer, contract });
  } catch (error) {
    res.status(400).json({ message: error.message || 'Failed to accept offer' });
  }
});

// PUT /api/offers/:id/reject — reject or withdraw offer
router.put('/:id/reject', protect, async (req, res) => {
  try {
    const offer = await Offer.findById(req.params.id).populate('vessel');
    if (!offer) {
      return res.status(404).json({ message: 'Offer not found' });
    }

    const isBuyer = offer.buyer.toString() === req.user._id.toString();
    const actionLabel = isBuyer ? 'Withdrawn' : 'Rejected';
    const historyAction = isBuyer ? 'Withdraw' : 'Reject';

    offer.status = actionLabel;
    offer.lastActionBy = req.user._id;
    offer.negotiationHistory.push({
      senderId: req.user._id,
      senderName: `${req.user.name} (${req.user.companyName})`,
      senderRole: req.user.role,
      action: historyAction,
      pricePerLdt: offer.offerPricePerLdt,
      totalAmount: offer.totalOfferAmount,
      message: req.body?.message || `Offer ${actionLabel.toLowerCase()}.`,
    });
    await offer.save();

    // Check if any other open offers remain on the vessel
    const openOffers = await Offer.countDocuments({
      vessel: offer.vessel._id,
      status: { $in: ['Pending', 'Countered'] },
    });
    if (openOffers === 0 && offer.vessel.status === 'Under Negotiation') {
      await Vessel.findByIdAndUpdate(offer.vessel._id, { status: 'Available' });
    }

    const populated = await populateOffer(Offer.findById(offer._id));
    const io = req.app.get('io');
    if (io) {
      io.to(offer._id.toString()).emit('offer:updated', populated);
      io.emit('offer:list_refresh', populated);
    }
    res.json(populated);
  } catch (error) {
    res.status(400).json({ message: 'Failed to update offer status' });
  }
});

// POST /api/offers/:id/note — real-time deal-room chat message
router.post('/:id/note', protect, async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || !String(message).trim()) {
      return res.status(400).json({ message: 'Message cannot be empty' });
    }

    const offer = await Offer.findById(req.params.id);
    if (!offer) return res.status(404).json({ message: 'Offer not found' });

    offer.negotiationHistory.push({
      senderId: req.user._id,
      senderName: `${req.user.name} (${req.user.companyName})`,
      senderRole: req.user.role,
      action: 'Note',
      pricePerLdt: offer.offerPricePerLdt,
      totalAmount: offer.totalOfferAmount,
      message: String(message).trim(),
    });
    await offer.save();

    const populated = await populateOffer(Offer.findById(offer._id));
    const io = req.app.get('io');
    if (io) {
      io.to(offer._id.toString()).emit('offer:updated', populated);
      io.emit('offer:list_refresh', populated);
    }
    res.json(populated);
  } catch (error) {
    res.status(400).json({ message: 'Failed to send deal-room message' });
  }
});

module.exports = router;
