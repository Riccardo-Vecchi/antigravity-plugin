'use strict';

// Reviewed upstream release. Updates require changing the pinned hashes.
// No installer scripts, model packages or deprecated cua-agent dependencies run.
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const VERSION = '0.87.0';
const ASSETS = Object.freeze({
  "linux-x64": [
    "linux-x86_64-binary.tar.gz",
    "80206d5a4573f9f8ed033dcadb5b2ceb35fc0b74bfd3074756f609b5c8bed131"
  ],
  "linux-arm64": [
    "linux-arm64-binary.tar.gz",
    "3891e5b76ecb86f8247401942aecf3a82b31945206a0191abf8e8754fc104003"
  ],
  "win32-x64": [
    "windows-x86_64-binary.zip",
    "5a0ceb799f8d7660f9479e47ade86c0c8b255886147d075bcec2581b87d63f78"
  ],
  "darwin-arm64": [
    "darwin-universal-binary.tar.gz",
    "e76bb4bda0a75246a23b89bf8145975d622545f9a0c79b6e00ef2eba7d34a24d"
  ],
  "darwin-x64": [
    "darwin-universal-binary.tar.gz",
    "e76bb4bda0a75246a23b89bf8145975d622545f9a0c79b6e00ef2eba7d34a24d"
  ]
});
const DRIVER_RELEASES = [[VERSION, ASSETS], ['0.82.1', {
  "linux-x64": [
    "linux-x86_64-binary.tar.gz",
    "0e9bdfb6d26342e5585c2fd52888de71440f123105d1356f278589f9b80caefd"
  ],
  "linux-arm64": [
    "linux-arm64-binary.tar.gz",
    "a078777839b883b2c68b47cd62100d964628effc1f5c56f83dd4e775b1e40aef"
  ],
  "win32-x64": [
    "windows-x86_64-binary.zip",
    "3ce6a9f4efb1c27e9dedda8d80755b294a1d8bcad2e854b58eda574f8c176b82"
  ],
  "darwin-arm64": [
    "darwin-universal-binary.tar.gz",
    "f9338e9e0e5899f9b979a8e8df51c1f641ef2fdf0ee73fb7f420821c58713434"
  ],
  "darwin-x64": [
    "darwin-universal-binary.tar.gz",
    "f9338e9e0e5899f9b979a8e8df51c1f641ef2fdf0ee73fb7f420821c58713434"
  ]
}], ['0.79.3', {
  "linux-x64": [
    "linux-x86_64-binary.tar.gz",
    "31b8f9d647087e6e6902b486f742610f17c8776c817e365085ddf71525389bb0"
  ],
  "linux-arm64": [
    "linux-arm64-binary.tar.gz",
    "eaf1479eb9804438527b3f0d614f5dd3b42fc2bce2946177081a31de293334d4"
  ],
  "win32-x64": [
    "windows-x86_64-binary.zip",
    "667966bce189e6fe86032096f5a632bdc05508064a04062476e77a15aa01c10d"
  ],
  "darwin-arm64": [
    "darwin-universal-binary.tar.gz",
    "0988f1818c5c0f1be0cb559123842f2721e19a8af76c01ec3bd7a3472c6a44e8"
  ],
  "darwin-x64": [
    "darwin-universal-binary.tar.gz",
    "0988f1818c5c0f1be0cb559123842f2721e19a8af76c01ec3bd7a3472c6a44e8"
  ]
}], ['0.73.7', {
  "linux-x64": [
    "linux-x86_64-binary.tar.gz",
    "dd1fe766084961b7b13117b87321d7fc501ace870eb2d50330ef94921ba1081e"
  ],
  "linux-arm64": [
    "linux-arm64-binary.tar.gz",
    "78fb9aa5808d9957a5d2fa1f6d65bd490ca1a724806760a71d38c51afd26d680"
  ],
  "win32-x64": [
    "windows-x86_64-binary.zip",
    "6c631eabe1504c613d16567a2df245c441a7f37f11ca7818416e5085f9b2d8c3"
  ],
  "darwin-arm64": [
    "darwin-universal-binary.tar.gz",
    "5a20e20d1decb87a411edbc9bacc5da3496761abd09033a50fba56fe5876c9b9"
  ],
  "darwin-x64": [
    "darwin-universal-binary.tar.gz",
    "5a20e20d1decb87a411edbc9bacc5da3496761abd09033a50fba56fe5876c9b9"
  ]
}], ['0.73.6', {
  "linux-x64": [
    "linux-x86_64-binary.tar.gz",
    "9685a512c4c75cbc4701017c948122e9f88f540f59c5b902406809e69761e151"
  ],
  "linux-arm64": [
    "linux-arm64-binary.tar.gz",
    "6803ab5c9fccd0d2ad413eb980f1452a384285ea7bccd4c7555341742844aa74"
  ],
  "win32-x64": [
    "windows-x86_64-binary.zip",
    "35e4c00552b92a247143d79bac7e4fd6e7fd3004cb5cfc9f40d65d8da2d4e0eb"
  ],
  "darwin-arm64": [
    "darwin-universal-binary.tar.gz",
    "4502c57342d0ebf5529a84c8efd00165e14acdf9f082a86f2161e6f404ccdc63"
  ],
  "darwin-x64": [
    "darwin-universal-binary.tar.gz",
    "4502c57342d0ebf5529a84c8efd00165e14acdf9f082a86f2161e6f404ccdc63"
  ]
}], ['0.73.0', {
  'linux-x64': ['linux-x86_64-binary.tar.gz', '9822c6744b1f1dc7f48702c6b06dfc08dd116b1772e97fcf5369f6e1dedcac00'],
  'linux-arm64': ['linux-arm64-binary.tar.gz', 'ba4a77b75989ded2fd88aecdd67edcc76f3adbae3aa385b7624dc2b1f69a083b'],
  'win32-x64': ['windows-x86_64-binary.zip', '39302a75c925a7ac842d9b9941f23415d50b8a3151d6d8f69997300902d41b37'],
  'darwin-arm64': ['darwin-universal-binary.tar.gz', '0997559cdde4679cfa2df7cca1f2aff5f4c8927e25d488d9447a027cc7232a81'],
  'darwin-x64': ['darwin-universal-binary.tar.gz', '0997559cdde4679cfa2df7cca1f2aff5f4c8927e25d488d9447a027cc7232a81'],
}], ['0.68.0', {
  'linux-x64': ['linux-x86_64-binary.tar.gz', '8e18942db45a3376519db960c4bb43c9804b29b93fa2d2491547583921a7c437'],
  'linux-arm64': ['linux-arm64-binary.tar.gz', 'b332ab000806b70ed91e98d3dda8eca5def338044bf891f402b5dac02715b713'],
  'win32-x64': ['windows-x86_64-binary.zip', '44704faba1e013e3859c8c11500e77d3303950c32634fd8980473516e5ba69ea'],
  'darwin-arm64': ['darwin-arm64.tar.gz', 'bfd2b1ea969906efa1449889dca2383d4b3937a12ed179920036a69fd25d1e08'],
  'darwin-x64': ['darwin-x86_64.tar.gz', 'ff9a847fa201fc1d01c50f541351c8bf294e3bee42b4b4fd1975a5063fd3eb6a'],
}], ['0.58.1', {
  'linux-x64': ['linux-x86_64-binary.tar.gz', 'c6270d240330aa12a3d643689daec160ddd9cfd4b8ad85963158b5f281db317b'],
  'linux-arm64': ['linux-arm64-binary.tar.gz', 'ced2aae2b75cf0e716fe70b778f66e19b2cd2772f990bd3442b3491365b46bd1'],
  'win32-x64': ['windows-x86_64-binary.zip', '1fb6557e901300a7d045d1cc462ad1f4ad184ba88e3dcd2b673bc03948336466'],
  'darwin-arm64': ['darwin-arm64.tar.gz', 'a50eb6913a0b54def8d3ec7cd7f6b2f924f0d91381c8c7de1efebcfe1f6ab4cc'],
  'darwin-x64': ['darwin-x86_64.tar.gz', '6a6f7198609f942096ea0459fd173dd1ab884b6dc5d752bd09c1df3ed55546e7'],
}], ['0.57.0', {
  'linux-x64': ['linux-x86_64-binary.tar.gz', '941fb984efd804516b850ba5734a33ee73a7c2132655c740d915d153e82a1949'],
  'linux-arm64': ['linux-arm64-binary.tar.gz', 'e67bee6c5e6024ebc5c38b6eb38ed24c1233b43874a43896d76e6ad04b8cc47e'],
  'win32-x64': ['windows-x86_64-binary.zip', '7b811a6c5f5f94ed9292a64d4c875ab176b806b4582e923cf7e5d4498e19199f'],
}], ['0.52.9', {
  'linux-x64': ['linux-x86_64-binary.tar.gz', 'f20c3d3b468778d03ec25bef32a40be2b83b3ef8961cf7816295acdbcf5ff273'],
  'linux-arm64': ['linux-arm64-binary.tar.gz', 'b3c1be792b132b9af8a0b3f54e9d2e3edab74860d27c1ed539f4907d111daf0a'],
  'win32-x64': ['windows-x86_64-binary.zip', 'b05c6ab050100d2b532dfa948c94742d0b95bfaf13e46e6ce44c1ee4224290e3'],
}], ['0.47.23', {
  'linux-x64': ['linux-x86_64-binary.tar.gz', '6fe5e63713eed904acef4c5ac6931264dba1f9239c16b37576c0b29c4b18c1b8'],
  'linux-arm64': ['linux-arm64-binary.tar.gz', '7bfa309fa2639c5d04bf2559af435b6bedcdd59b53e31975ac2d1025a22fb6bb'],
  'win32-x64': ['windows-x86_64-binary.zip', '3f2180741bf695f1c862ca64361aaf2f2688bf75d37792b42df842d176002beb'],
}], ['0.46.1', {
  'linux-x64': ['linux-x86_64-binary.tar.gz', '3f45c54b736bb8cbd75b4ad90095fceea9a787c22bc9e60b17ca1c8215dcc96b'],
  'linux-arm64': ['linux-arm64-binary.tar.gz', 'c1cf1f9635153cf9c347310008669893928d5e043db7522b37dfc59f0caef5f5'],
  'win32-x64': ['windows-x86_64-binary.zip', 'ec49cca509f25f65db2fa917718215f55f959d5ef650bf8ab2238a201d5666ac'],
}]];

async function driverDirectories(directory, platform, arch = process.arch) {
  const result = [];
  for (const [version, assets] of DRIVER_RELEASES) {
    const folder = path.join(directory, 'driver-' + version);
    const stat = await fs.lstat(folder).catch(error => {
      if (error.code !== 'ENOENT') throw error;
      return null;
    });
    if (!stat) continue;
    let owned = false;
    const asset = assets[`${platform}-${arch}`];
    if (asset && stat.isDirectory() && !stat.isSymbolicLink()) {
      try {
        const file = path.join(folder, 'receipt.json');
        const receiptStat = await fs.lstat(file);
        if (receiptStat.isFile() && receiptStat.size <= 4096) {
          const receipt = JSON.parse(await fs.readFile(file, 'utf8'));
          owned = receipt.version === version && receipt.sha256 === asset[1];
        }
      } catch {}
    }
    result.push({version, folder, owned});
  }
  return result;
}

async function installedDriver(directory, executable, platform) {
  for (const item of await driverDirectories(directory, platform)) {
    if (!item.owned) continue;
    const file = path.join(item.folder, executable);
    const stat = await fs.lstat(file).catch(() => null);
    if (stat?.isFile()) return {...item, file};
  }
  return null;
}


async function downloadVerified(destination, platform, arch, fetcher = fetch, signal, onProgress = () => {}) {
  const asset = ASSETS[`${platform}-${arch}`];
  if (!asset) throw Error('Unsupported computer-use platform.');
  const name = `cua-driver-rs-${VERSION}-${asset[0]}`;
  const response = await fetcher(`https://github.com/trycua/cua/releases/download/cua-driver-rs-v${VERSION}/${name}`, {signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(120000)]) : AbortSignal.timeout(120000)});
  if (!response.ok || !response.body) throw Error('Driver download failed.');
  const file = await fs.open(destination, 'wx', 0o600);
  const hash = crypto.createHash('sha256');
  let size = 0;
  const length = Number(response.headers?.get('content-length'));
  const total = Number.isSafeInteger(length) && length > 0 ? length : null;
  try {
    for await (const chunk of response.body) {
      size += chunk.length;
      if (size > 90 * 1024 * 1024) throw Error('Driver download is too large.');
      hash.update(chunk);
      await file.writeFile(chunk);
      onProgress({phase:'download',received:size,total});
    }
    await file.sync();
  } finally { await file.close(); }
  onProgress({phase:'verify',received:size,total});
  if (hash.digest('hex') !== asset[1]) throw Error('Driver checksum verification failed.');
  return {version: VERSION, sha256: asset[1], name};
}

async function install(directory, adapter, {platform = process.platform, arch = process.arch, fetcher, signal, onProgress = () => {}, validate = async () => {}} = {}) {
  await fs.mkdir(path.dirname(directory), {recursive: true, mode: 0o700});
  const temporary = await fs.mkdtemp(path.join(path.dirname(directory), '.driver-install-'));
  try {
    const archive = path.join(temporary, platform === 'win32' ? 'release.zip' : 'release.tar.gz');
    onProgress({phase:'download',received:0,total:null});
    const receipt = await downloadVerified(archive, platform, arch, fetcher, signal, onProgress);
    const payload = path.join(temporary, 'payload');
    await fs.mkdir(payload, {mode: 0o700});
    onProgress({phase:'extract'});await adapter.extract(archive, payload);
    await validate(path.join(payload, adapter.executable));
    await fs.writeFile(path.join(payload, 'receipt.json'), JSON.stringify(receipt) + '\n', {mode: 0o600});
    // Never replace a driver underneath running MCP sessions.
    await fs.rename(payload, directory);
    return receipt;
  } finally { await fs.rm(temporary, {recursive: true, force: true}); }
}
function releaseVersion(tag) {
  const match = /^cua-driver-rs-v(\d{1,6}\.\d{1,6}\.\d{1,6})$/.exec(tag || '');
  return match?.[1];
}
function compareVersions(a,b) {
  const left=a.split('.').map(Number),right=b.split('.').map(Number);
  for(let i=0;i<3;i++)if(left[i]!==right[i])return left[i]-right[i];
  return 0;
}
async function checkForUpdates(fetcher = fetch) {
  const signal = AbortSignal.timeout(15000);
  let latest;
  // Cua is a monorepo: /releases/latest can point at Spaces or a nightly.
  // Numeric Driver tags are regular releases, even when GitHub flags them preview.
  for(let page=1;page<=3;page++) {
    const response=await fetcher(`https://api.github.com/repos/trycua/cua/releases?per_page=100&page=${page}`,{signal,headers:{Accept:'application/vnd.github+json','User-Agent':'Antigravity-Plugin'}});
    if(!response.ok)throw Error('updateCheckFailed');
    const text=await response.text();if(text.length>12*1024*1024)throw Error('updateCheckFailed');
    const releases=JSON.parse(text);if(!Array.isArray(releases))throw Error('updateCheckFailed');
    for(const item of releases) {
      const version=releaseVersion(item.tag_name);
      if(!item.draft && version && (!latest || compareVersions(version,latest.version)>0))latest={version,prerelease:!!item.prerelease};
    }
    if(releases.length<100)break;
  }
  if(!latest)throw Error('updateCheckFailed');
  return {...latest,reviewedVersion:VERSION,available:compareVersions(latest.version,VERSION)>0,
    url:`https://github.com/trycua/cua/releases/tag/cua-driver-rs-v${latest.version}`,checkedAt:new Date().toISOString()};
}
module.exports = {VERSION, ASSETS, driverDirectories, installedDriver, downloadVerified, install, releaseVersion, compareVersions, checkForUpdates};
