import express from 'express';
import { protect, restrictTo } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import adapter from '../lib/adapter.js';

const router = express.Router();

// Get all products (approved only)
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, search, category } = req.query;
    const filter = { status: 'approved' };
    if (search) filter.text = search;
    if (category) filter.category = category;
    const products = await adapter.findProducts(filter, { page, limit });
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Supplier: Create product
router.post('/', protect, restrictTo('supplier'), upload.array('images', 5), async (req, res) => {
  try {
    const images = (req.files || []).map(f => f.path || f.filename || f.url || f.location);
    const productData = { ...req.body, supplierId: req.user._id || req.user.id, images };
    const product = await adapter.createProduct(productData);
    res.status(201).json(product);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Supplier: Get my products
router.get('/my-products', protect, restrictTo('supplier'), async (req, res) => {
  try {
    const products = await adapter.findProductsBySupplier(req.user._id || req.user.id);
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;