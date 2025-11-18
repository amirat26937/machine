import express from 'express';
import { protect, restrictTo } from '../middleware/auth.js';
import adapter from '../lib/adapter.js';

const router = express.Router();

router.use(protect, restrictTo('admin'));

/**
 * @route GET /api/admin/pending
 * @desc List pending products for admin approval
 * @access Admin (protected)
 */
router.get('/pending', async (req, res) => {
  try {
    const products = await adapter.findPendingProducts();
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * @route PATCH /api/admin/approve/:id
 * @desc Approve a pending product
 * @access Admin (protected)
 */
router.patch('/approve/:id', async (req, res) => {
  try {
    const product = await adapter.updateProductStatus(req.params.id, 'approved');
    res.json(product);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;