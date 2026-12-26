import test from 'node:test';
import assert from 'node:assert/strict';
import { startCamera } from '../src/Pages/cameraStream.js';

function makeStream() {
  const track = {stopped:false,stop() { this.stopped = true; },getSettings:() => ({deviceId:'camera1'})};
  return {track,getTracks:() => [track],getVideoTracks:() => [track]};
}

test('camera requests live video only, attaches it and releases the device on close',async () => {
  const stream = makeStream();
  const video = {play:async () => {}};
  let options,stop;
  const devices = {
    getUserMedia:async request => { options = request; return stream; },
    enumerateDevices:async () => [{kind:'audioinput'},{kind:'videoinput'}],
  };
  const cameras = await new Promise((resolve,reject) => {
    stop = startCamera(video,'camera1',(_,list) => { if (list) resolve(list); },reject,devices);
  });
  assert.equal(options.audio,false);
  assert.equal(options.video.deviceId.exact,'camera1');
  assert.equal(video.srcObject,stream);
  assert.equal(cameras.length,1);
  stop();
  assert.equal(stream.track.stopped,true);
  assert.equal(video.srcObject,null);
});

test('closing before permission resolves stops the late stream',async () => {
  const stream = makeStream();
  const devices = { getUserMedia:async () => stream };
  const stop = startCamera({},'',assert.fail,assert.fail,devices);
  stop();
  await Promise.resolve();
  assert.equal(stream.track.stopped,true);
});

test('permission denial reports an actionable camera error',async () => {
  const devices = { getUserMedia:async () => { throw new DOMException('Denied','NotAllowedError'); } };
  const message = await new Promise(resolve => startCamera({},'',assert.fail,resolve,devices));
  assert.match(message,/access is blocked/);
});

test('insecure origins and embedded policies explain restrictions before requesting video', async () => {
  const devices = { getUserMedia:assert.fail };
  for (const [environment,expected] of [
    [{isSecureContext:false},/HTTPS/],
    [{document:{permissionsPolicy:{allowsFeature:() => false}}},/directly in Chrome/],
  ]) {
    const message = await new Promise(resolve => startCamera({},'',assert.fail,resolve,devices,environment));
    assert.match(message,expected);
  }
});

test('video playback failure is distinct from a camera permission denial', async () => {
  const stream = makeStream();
  const video = { play:async () => { throw new DOMException('Playback blocked','NotAllowedError'); } };
  const result = await new Promise(resolve => startCamera(video,'',assert.fail,resolve,{getUserMedia:async () => stream}));
  assert.match(result,/could not play/);
  assert.equal(stream.track.stopped,true);
});
