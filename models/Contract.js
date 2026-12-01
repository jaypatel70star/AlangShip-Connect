const mongoose = require('mongoose');

const milestoneSchema = new mongoose.Schema(
  {
    done: { type: Boolean, default: false },
    date: { type: Date, default: null },
    note: { type: String, default: '' },
  },
  { _id: false }
);

const contractSchema = new mongoose.Schema(
  {
    contractNumber: {
      type: String,
      unique: true,
      required: true,
    },
    offer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Offer',
      required: true,
    },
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
    agreedPricePerLdt: {
      type: Number,
      required: true,
    },
    ldt: {
      type: Number,
      required: true,
    },
    totalContractValue: {
      type: Number,
      required: true,
    },
    exchangeRateInr: {
      type: Number,
      default: 84.5,
    },
    totalContractValueInr: {
      type: Number,
    },
    brokerageRate: {
      type: Number,
      default: 1.5,
    },
    brokerageAmount: {
      type: Number,
      default: 0,
    },
    alangPlotNumber: {
      type: String,
      required: true,
    },
    paymentTerms: {
      type: String,
      required: true,
    },
    deliveryLocation: {
      type: String,
      default: 'Alang-Sosiya Ship Recycling Yard, Bhavnagar, Gujarat, India',
    },
    irrevocableLcCommission: {
      enabled: { type: Boolean, default: true },
      commissionPct: { type: Number, default: 1.5 },
      escrowBank: {
        type: String,
        default: 'State Bank of India (Bhavnagar Trade Finance Desk)',
      },
      splitInstructionCode: {
        type: String,
        default: 'SWIFT MT700 — IRREVOCABLE COMMISSION SPLIT',
      },
      lcNumber: {
        type: String,
        default: '',
        trim: true,
      },
    },
    buyerSigned: { type: Boolean, default: false },
    buyerSignedAt: { type: Date, default: null },
    sellerSigned: { type: Boolean, default: false },
    sellerSignedAt: { type: Date, default: null },
    brokerVerified: { type: Boolean, default: false },
    brokerVerifiedAt: { type: Date, default: null },
    milestones: {
      moaSigned: { type: milestoneSchema, default: () => ({}) },
      gmbClearance: { type: milestoneSchema, default: () => ({}) },
      customsNoC: { type: milestoneSchema, default: () => ({}) },
      gasFreeCert: { type: milestoneSchema, default: () => ({}) },
      beachingCompleted: { type: milestoneSchema, default: () => ({}) },
      finalPayout: { type: milestoneSchema, default: () => ({}) },
    },
    status: {
      type: String,
      enum: ['Draft', 'Active', 'In Progress', 'Beached', 'Completed', 'Cancelled'],
      default: 'Draft',
    },
  },
  { timestamps: true }
);

contractSchema.pre('save', function (next) {
  this.totalContractValueInr = Math.round(this.totalContractValue);
  next();
});

module.exports = mongoose.model('Contract', contractSchema);
