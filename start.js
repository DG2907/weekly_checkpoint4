import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

console.log('=========================================');
console.log('🚀 Starting Full-Stack Student Portal...');
console.log('=========================================');

// Start Express Backend Server
const backend = spawn('npm', ['start'], { 
  cwd: path.join(__dirname, 'server'), 
  stdio: 'inherit', 
  shell: true 
});

// Start Vite Frontend Server and Automatically Open Browser
const frontend = spawn('npm', ['run', 'dev', '--', '--open'], { 
  cwd: __dirname, 
  stdio: 'inherit', 
  shell: true 
});

// Handle termination cleanly
process.on('SIGINT', () => {
  console.log('\nShutting down servers...');
  backend.kill('SIGINT');
  frontend.kill('SIGINT');
  process.exit();
});
