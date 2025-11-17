const express = require("express");
const mongoose = require("mongoose");
const axios = require("axios");
require("dotenv").config();

const app = express();
app.use(express.json());

const OrderSchema = new mongoose.Schema({
  userId: String,
  productIds: [String],
  total: Number,
  status: { type: String, default: "Created" }
});
const Order = mongoose.model("Order", OrderSchema);

// DB
mongoose
  .connect(process.env.DB_URI)
  .then(() => console.log("✅ Order Service connected to MongoDB"))
  .catch(err => console.error("❌ DB error (order-service):", err));

const PRODUCT_SERVICE_URL =
  process.env.PRODUCT_SERVICE_URL || "http://product-service:8081";

// Health
app.get("/", (req, res) => res.send("Order Service Running ✅"));

// Create order
app.post("/api/orders", async (req, res) => {
  const { userId, productIds } = req.body;
  try {
    const productRes = await axios.get(`${PRODUCT_SERVICE_URL}/api/products`);
    const allProducts = productRes.data;

    const selected = allProducts.filter(p =>
      productIds.includes(String(p._id))
    );
    const total = selected.reduce(
      (sum, p) => sum + Number(p.price || 0),
      0
    );

    const order = new Order({ userId, productIds, total });
    await order.save();

    res.json({ message: "✅ Order created", total, orderId: order._id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error creating order" });
  }
});

// List orders
app.get("/api/orders", async (req, res) => {
  const orders = await Order.find();
  res.json(orders);
});

const PORT = 8082;
app.listen(PORT, () => console.log(`Order Service on port ${PORT}`));
