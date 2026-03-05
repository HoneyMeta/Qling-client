// 开发启动脚本 - 清除 ELECTRON_RUN_AS_NODE 环境变量
const { spawn } = require('child_process');

// 删除 ELECTRON_RUN_AS_NODE 环境变量
delete process.env.ELECTRON_RUN_AS_NODE;

// 启动 vite
const child = spawn('npx', ['vite'], {
  stdio: 'inherit',
  shell: true,
  env: process.env
});

child.on('close', (code) => {
  process.exit(code);
});
