import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcrypt';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const CHATS_FILE = path.join(DATA_DIR, 'chats.json');

function ensureFiles() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, JSON.stringify([]));
  if (!fs.existsSync(PRODUCTS_FILE)) fs.writeFileSync(PRODUCTS_FILE, JSON.stringify([]));
  if (!fs.existsSync(CHATS_FILE)) fs.writeFileSync(CHATS_FILE, JSON.stringify([]));
}

function readJSON(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8') || '[]');
  } catch (e) {
    return [];
  }
}

function writeJSON(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

/**
 * Simple file-backed adapter used when no MongoDB is configured.
 */
const adapter = {
  async init() {
    ensureFiles();
  },

  async createUser({ email, password, role = 'buyer', companyName }) {
    const users = readJSON(USERS_FILE);
    if (users.find(u => u.email === email)) throw new Error('Email already exists');
    const hashed = await bcrypt.hash(password, 12);
    const user = { _id: Date.now().toString(36) + Math.random().toString(36).slice(2), email, password: hashed, role, companyName, createdAt: new Date().toISOString() };
    users.push(user);
    writeJSON(USERS_FILE, users);
    return { id: user._id, email: user.email, role: user.role, companyName: user.companyName };
  },

  async findUserByEmail(email) {
    const users = readJSON(USERS_FILE);
    return users.find(u => u.email === email) || null;
  },

  async findUserById(id) {
    const users = readJSON(USERS_FILE);
    return users.find(u => u._id === id || u.id === id) || null;
  },

  async createProduct(data) {
    const products = readJSON(PRODUCTS_FILE);
    const product = {
      _id: Date.now().toString(36) + Math.random().toString(36).slice(2),
      name: data.name,
      price: Number(data.price) || 0,
      moq: Number(data.moq) || 1,
      description: data.description || '',
      category: data.category || 'General',
      supplierId: data.supplierId,
      images: data.images || [],
      status: data.status || 'pending',
      createdAt: new Date().toISOString()
    };
    products.push(product);
    writeJSON(PRODUCTS_FILE, products);
    return product;
  },

  async createThread(participants = []) {
    const chats = readJSON(CHATS_FILE);
    const thread = { id: Date.now().toString(36) + Math.random().toString(36).slice(2), participants, messages: [], createdAt: new Date().toISOString() };
    chats.push(thread);
    writeJSON(CHATS_FILE, chats);
    return thread;
  },

  async addMessage(threadId, fromUserId, text) {
    const chats = readJSON(CHATS_FILE);
    const t = chats.find(c => c.id === threadId);
    if (!t) throw new Error('Thread not found');
    const msg = { id: Date.now().toString(36) + Math.random().toString(36).slice(2), from: fromUserId, text, createdAt: new Date().toISOString() };
    t.messages.push(msg);
    writeJSON(CHATS_FILE, chats);
    return msg;
  },

  async getThreadMessages(threadId) {
    const chats = readJSON(CHATS_FILE);
    const t = chats.find(c => c.id === threadId);
    return t ? t.messages : [];
  },

  async findOrCreateThreadBetween(userA, userB) {
    const chats = readJSON(CHATS_FILE);
    let t = chats.find(c => {
      const p = c.participants || [];
      return p.includes(userA) && p.includes(userB) && p.length === 2;
    });
    if (!t) {
      t = await this.createThread([userA, userB]);
    }
    return t;
  },

  async getUserThreads(userId) {
    const chats = readJSON(CHATS_FILE);
    return chats.filter(c => (c.participants || []).includes(userId));
  },

  async findProducts(filter = {}, options = {}) {
    const products = readJSON(PRODUCTS_FILE);
    let res = products.slice();
    if (filter.status) res = res.filter(p => p.status === filter.status);
    if (filter.category) res = res.filter(p => p.category === filter.category);
    if (filter.text) {
      const q = filter.text.toLowerCase();
      res = res.filter(p => (p.name + ' ' + p.description).toLowerCase().includes(q));
    }
    // sort by createdAt desc
    res.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const page = Number(options.page) || 1;
    const limit = Number(options.limit) || 10;
    const start = (page - 1) * limit;
    return res.slice(start, start + limit);
  },

  async findProductsBySupplier(supplierId) {
    const products = readJSON(PRODUCTS_FILE);
    return products.filter(p => p.supplierId === supplierId).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async findPendingProducts() {
    const products = readJSON(PRODUCTS_FILE);
    return products.filter(p => p.status === 'pending');
  },

  async updateProductStatus(id, status) {
    const products = readJSON(PRODUCTS_FILE);
    const idx = products.findIndex(p => p._id === id);
    if (idx === -1) throw new Error('Not found');
    products[idx].status = status;
    writeJSON(PRODUCTS_FILE, products);
    return products[idx];
  },

  async findProductById(id) {
    const products = readJSON(PRODUCTS_FILE);
    return products.find(p => p._id === id) || null;
  }
};

await adapter.init();
export default adapter;
