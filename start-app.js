const { spawn } = require('child_process');
const http = require('http');
const path = require('path');

const rootDir = __dirname;
const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

console.log('====================================================');
console.log('  Starting AlangShip Connect (MERN Stack)...');
console.log('====================================================\n');

const spawnProcess = (label, command, args, cwd) => {
  const proc = spawn(command, args, {
    cwd,
    shell: isWin,
    stdio: ['inherit', 'pipe', 'pipe'],
  });

  const prefixStream = (stream, isErr = false) => {
    let buffer = '';
    stream.on('data', (chunk) => {
      buffer += chunk.toString();
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop();
      for (const line of lines) {
        if (line.trim()) {
          const out = `[${label}] ${line}`;
          if (isErr) console.error(out);
          else console.log(out);
        }
      }
    });
  };

  prefixStream(proc.stdout, false);
  prefixStream(proc.stderr, true);
  return proc;
};

const serverProc = spawnProcess('API', 'node', ['--watch', 'server.js'], path.join(rootDir, 'server'));
const clientProc = spawnProcess('WEB', npmCmd, ['run', 'dev'], path.join(rootDir, 'client'));

let browserOpened = false;

const checkReady = () => {
  if (browserOpened) return;
  const req = http.get('http://localhost:5173', (res) => {
    res.resume();
    if (!browserOpened) {
      browserOpened = true;
      console.log('\n[READY] AlangShip Connect is live at http://localhost:5173');
      console.log('[READY] API Server listening at http://localhost:5000\n');
      if (isWin) {
        spawn('cmd', ['/c', 'start', '', 'http://localhost:5173'], { detached: true, stdio: 'ignore' });
      }
    }
  });
  req.on('error', () => {
    setTimeout(checkReady, 1000);
  });
  req.end();
};

setTimeout(checkReady, 1800);

const shutdown = () => {
  console.log('\nShutting down AlangShip Connect...');
  serverProc.kill();
  clientProc.kill();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
