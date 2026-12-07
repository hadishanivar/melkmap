// PM2 process file — keeps Melk Map running on a Windows server (or Linux).
//
//   npm ci && npm run build
//   pm2 start ecosystem.config.cjs
//   pm2 save
//
// Auto-start after a reboot (Windows):
//   npm i -g pm2-windows-startup
//   pm2-startup install
//
// See docs/windows-server.md for the full walkthrough.
module.exports = {
  apps: [
    {
      name: 'melkmap',
      // Run Vite directly so PM2 owns a single process tree (no extra npm/shell
      // wrapper that can leave orphaned workerd processes behind on restart).
      script: 'node_modules/vite/bin/vite.js',
      args: 'preview --host 0.0.0.0 --port 4002',
      cwd: __dirname,
      interpreter: 'node',
      exec_mode: 'fork',
      instances: 1,
      autorestart: true,
      restart_delay: 3000,
      max_restarts: 20,
      kill_timeout: 8000,
      max_memory_restart: '700M',
      windowsHide: true,
      env: {
        NODE_ENV: 'production',
      },
      out_file: './logs/out.log',
      error_file: './logs/error.log',
      merge_logs: true,
      time: true,
    },
  ],
};
