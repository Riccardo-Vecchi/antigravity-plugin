'use strict';
const path = require('node:path');
const crypto = require('node:crypto');
const net = require('node:net');
const { iconPath } = require('../common/icon-path.cjs');
const { connect, loopbackSocket } = require('../common/cdp-connection.cjs');
const { installNativeController } = require('./native-controller.cjs');
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function trayObject(client) {
  const fn = await client.call('Runtime.evaluate', {
    expression: `(()=>{const load=process.mainModule.require.bind(process.mainModule);if(!load('electron').app.isReady())return null;return load(load('node:path').join(process.resourcesPath,'app.asar','dist','tray.js')).updateTrayAgentCount;})()`,
    returnByValue: false,
  });
  if (fn.exceptionDetails || fn.result?.type !== 'function') return null;
  const properties = await client.call('Runtime.getProperties', {
    objectId: fn.result.objectId,
    ownProperties: false,
  });
  const scopes = properties.internalProperties?.find((p) => p.name === '[[Scopes]]')
    ?.value?.objectId;
  if (!scopes) return null;
  const list = await client.call('Runtime.getProperties', {
    objectId: scopes,
    ownProperties: true,
  });
  for (const scope of list.result.filter((p) =>
    p.value?.description?.startsWith('Closure'),
  )) {
    const variables = await client.call('Runtime.getProperties', {
      objectId: scope.value.objectId,
      ownProperties: true,
    });
    const tray = variables.result.find((p) => p.name === 'tray')?.value;
    if (tray?.objectId && tray.subtype !== 'null') return tray.objectId;
  }
  return null;
}

async function attachNative(endpoint, paths) {
  const client = await connect(endpoint);
  try {
    await client.call('Runtime.evaluate', {
      expression: `process.stderr?.on?.('error',e=>{if(e.code==='EPIPE')return;});process.stdout?.on?.('error',e=>{if(e.code==='EPIPE')return;});globalThis.__AGPAInspectorTimer__=setTimeout(()=>process.mainModule.require('node:inspector').close(),90000);globalThis.__AGPAInspectorTimer__.unref();true`,
      returnByValue: true,
    });
    let tray = null;
    for (let attempt = 0; attempt < 120 && !tray; attempt++) {
      tray = await trayObject(client);
      if (!tray) await pause(250);
    }
    if (!tray) throw Error('The native Antigravity tray is not available.');
    const options = {
      requestFile: path.join(paths.configDir, 'macos-icon-request.json'),
      statusFile: path.join(paths.configDir, 'macos-native-status.json'),
      geminiPng: iconPath('gemini-512.png'),
      geminiTrayPng: iconPath('gemini-64.png'),
      nonce: crypto.randomUUID(),
      inspectorPort: Number(new URL(endpoint).port),
    };
    const result = await client.call('Runtime.callFunctionOn', {
      objectId: tray,
      functionDeclaration: installNativeController.toString(),
      arguments: [{ value: options }],
      returnByValue: true,
    });
    if (result.exceptionDetails)
      throw Error('Could not attach the native icon controller.');
    return result.result.value;
  } finally {
    await scheduleInspectorClose(client).catch(() => {});
    client.close();
  }
}

async function scheduleInspectorClose(client) {
  const result = await client.call('Runtime.evaluate', {
    expression: `(()=>{const inspector=process.mainModule.require('node:inspector');setTimeout(()=>{inspector.close();globalThis.__AGPAMacOSNativeIcons__?.markInspectorClosed();},100).unref();clearTimeout(globalThis.__AGPAInspectorTimer__);return true;})()`,
    returnByValue: true,
  });
  if (result.result?.value !== true) throw Error('Could not schedule inspector cleanup.');
}

function inspectorClosed(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ host: '127.0.0.1', port });
    socket.setTimeout(500, () => socket.destroy());
    socket.once('connect', () => socket.destroy());
    socket.once('error', (error) => resolve(error.code === 'ECONNREFUSED'));
    socket.once('close', () => resolve(false));
  });
}

async function ensureInspectorClosed(endpoint) {
  const port = Number(new URL(loopbackSocket(endpoint)).port);
  // The first connection may fail before the app receives its cleanup timer.
  for (let attempt = 0; attempt < 3; attempt++) {
    await pause(200);
    if (await inspectorClosed(port)) return true;
    let client;
    try {
      client = await connect(endpoint, { connectTimeout: 1000, requestTimeout: 1000 });
      await scheduleInspectorClose(client);
    } catch {
    } finally {
      client?.close();
    }
  }
  await pause(200);
  return inspectorClosed(port);
}

module.exports = { attachNative, ensureInspectorClosed };
