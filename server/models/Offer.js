const mongoose = require('mongoose');

const negotiationEntrySchema = new mongoose.Schema(
  {
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    senderName: {
      type: String,
      required: true,
    },
    senderRole: {
      type: String,
      required: true,
    },
    action: {
      type: String,
      enum: ['Offer', 'Counter', 'Accept', 'Reject', 'Withdraw', 'Note'],
      required: true,
    },
    pricePerLdt: {
      type: Number,
      required: true,
    },
    totalAmount: {
      type: Number,
      required: true,
    },
    message: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

const offerSchema = new mongoose.Schema(
  {
    vessel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vessel',
      required: true,
    },
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    broker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    offerPricePerLdt: {
      type: Number,
      required: [true, 'Offer price per LDT is required'],
      min: 100,
    },
    totalOfferAmount: {
      type: Number,
      required: true,
    },
    brokerageRate: {
      type: Number,
      default: 1.5,
      min: 0,
      max: 10,
    },
    brokerageAmount: {
      type: Number,
      default: 0,
    },
    alangPlotNumber: {
      type: String,
      required: [true, 'Alang-Sosiya Plot Number is required'],
      trim: true,
    },
    paymentTerms: {
      type: String,
      enum: [
        '100% Irrevocable L/C at Sight',
        '30% Deposit + 70% on Beaching',
        'Cash Against Documents (CAD)',
        '10% Escrow + 90% L/C on Arrival',
      ],
      default: '100% Irrevocable L/C at Sight',
    },
    proposedBeachingTide: {
      type: String,
      default: 'Next Spring Tide Window',
      trim: true,
    },
    ncndAccepted: {
      type: Boolean,
      default: true,
    },
    ncndReference: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['Pending', 'Countered', 'Accepted', 'Rejected', 'Withdrawn'],
      default: 'Pending',
    },
    lastActionBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    negotiationHistory: [negotiationEntrySchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Offer', offerSchema);
