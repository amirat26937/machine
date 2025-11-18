import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import jwt from 'jsonwebtoken';
import { io } from 'socket.io-client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

async function main(){
  const users = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8')) || [];
  const buyer = users.find(u=>u._id && u.role === 'buyer') || users[0];
  const supplier = users.find(u=>u._id && u.role === 'supplier') || users[1] || users[0];
  if (!buyer || !supplier) {
    console.error('No users found in data/users.json');
    process.exit(1);
  }

  const secret = process.env.JWT_SECRET || 'devsecret';
  const token = jwt.sign({ id: buyer._id || buyer.id, email: buyer.email, role: buyer.role }, secret, { expiresIn: '2h' });

  const API = process.env.API_BASE || 'http://localhost:5000/api';

  console.log('Using buyer', buyer.email, 'and supplier', supplier.email);

  // Create or get a thread between buyer and supplier
  const threadRes = await fetch(API + '/chat/thread', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
    body: JSON.stringify({ otherUserId: supplier._id })
  });
  const thread = await threadRes.json();
  console.log('Thread:', thread.id || thread._id || thread);

  // Connect socket.io client as buyer
  const socket = io(API.replace('/api',''), { auth: { token } });

  socket.on('connect', () => {
    console.log('Socket connected', socket.id);
    socket.emit('joinThread', thread.id || thread._id || thread);
    // send a test message
    socket.emit('message', { threadId: thread.id || thread._id || thread, text: 'Hello from test client at ' + new Date().toISOString() });
  });

  socket.on('message', (data) => {
    console.log('Received message event:', JSON.stringify(data, null, 2));
    // exit shortly after receiving our message
    setTimeout(()=>{
      socket.close();
      process.exit(0);
    }, 500);
  });

  socket.on('connect_error', (err) => {
    console.error('Socket connection error', err && err.message);
    process.exit(1);
  });

  // safety timeout
  setTimeout(()=>{
    console.error('Test timed out');
    socket.close();
    process.exit(1);
  }, 15000);
}

main().catch(err=>{ console.error(err); process.exit(1); });
