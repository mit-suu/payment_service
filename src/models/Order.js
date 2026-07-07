import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema(
  {
    order_id: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    client_id: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    reference_code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    callback_url: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['pending', 'paid', 'failed'],
      default: 'pending',
      index: true,
    },
    sepay_transaction_id: {
      type: Number,
      unique: true,
      sparse: true,
    },
    webhook_payload: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    created_at: {
      type: Date,
      default: Date.now,
    },
    paid_at: {
      type: Date,
      default: null,
    },
  },
  {
    versionKey: false,
  },
);

const Order = mongoose.model('Order', orderSchema);

export default Order;
