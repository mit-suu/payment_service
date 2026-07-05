import mongoose from 'mongoose';

const clientAppSchema = new mongoose.Schema(
  {
    client_id: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    api_key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    created_at: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  },
);

const ClientApp = mongoose.model('ClientApp', clientAppSchema);

export default ClientApp;
