const fs = require('fs');
const path = require('path');

const dirs = [
  'packages/blockchain/src/wallet',
  'packages/blockchain/src/abi',
  'packages/blockchain/src/helpers',
  'packages/blockchain/src/config',
  'packages/keeperhub/src/client',
  'packages/keeperhub/src/config',
  'packages/keeperhub/src/types',
  'packages/keeperhub/src/utilities'
];

dirs.forEach(d => fs.mkdirSync(path.join('.', d), { recursive: true }));

const backendModules = ['auth', 'users', 'wallet', 'agent', 'execution', 'audit', 'notification', 'portfolio'];
const backendFiles = ['controller.ts', 'service.ts', 'routes.ts', 'validation.ts', 'types.ts'];

backendModules.forEach(mod => {
  const dir = path.join('.', 'apps/backend/src/modules', mod);
  fs.mkdirSync(dir, { recursive: true });
  backendFiles.forEach(file => {
    fs.writeFileSync(path.join(dir, file), '// ' + file + ' for ' + mod + '\n');
  });
});

fs.writeFileSync('packages/blockchain/package.json', JSON.stringify({
  name: "@keeperhub/blockchain",
  version: "1.0.0",
  main: "src/index.ts",
  dependencies: {
    "ethers": "^6.13.0",
    "viem": "^2.21.0"
  }
}, null, 2));

fs.writeFileSync('packages/keeperhub/package.json', JSON.stringify({
  name: "@keeperhub/sdk",
  version: "1.0.0",
  main: "src/index.ts"
}, null, 2));

console.log('Scaffolding for Steps 13, 14, 15 complete!');
