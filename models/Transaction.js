const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema(
  {
    transactionRef: {
      type: String,
      unique: true,
      required: true,
    },
    contract: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contract',
      required: true,
    },
    vessel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vessel',
      required: true,
    },
    payer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    payee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    broker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    type: {
      type: String,
      enum: [
        'Earnest Deposit (10%)',
        'Letter of Credit Settlement',
        'Balance on Beaching',
        'Brokerage Commission',
        'GMB & Customs Port Dues',
      ],
      required: true,
    },
    amountUsd: {
      type: Number,
      required: true,
      min: 1,
    },
    amountInr: {
      type: Number,
    },
    paymentMethod: {
      type: String,
      enum: ['SWIFT Wire', 'Irrevocable L/C', 'RTGS / NEFT', 'Escrow'],
      default: 'Irrevocable L/C',
    },
    status: {
      type: String,
      enum: ['Pending', 'Processing', 'Cleared', 'Disputed'],
      default: 'Pending',
    },
    paidAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

transactionSchema.pre('save', function (next) {
  if (!this.amountInr) {
    this.amountInr = Math.round(this.amountUsd);
  }
  next();
});

module.exports = mongoose.model('Transaction', transactionSchema);
