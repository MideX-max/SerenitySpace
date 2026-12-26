export function cameraMessage(error, embedded = false) {
  switch (error.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return embedded
        ? 'Camera access is blocked inside this page. Open Serenity Space directly in your browser and allow the camera.'
        : 'Camera access is blocked. In your browser’s site settings, set Camera to Allow. If you’re in an in-app browser, open this link in Chrome, Edge or Safari. Also check camera access for your browser in device settings.';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No camera was found. Connect a camera or choose a photo from Gallery.';
    case 'NotReadableError':
    case 'AbortError':
      return 'The camera is busy. Close other apps using it and try again.';
    default:
      return 'Couldn’t open the camera. Try again or use Gallery.';
  }
}

// Always release the stream, even when permission resolves after leaving the camera.
export function startCamera(video, deviceId, ready, fail, devices = navigator.mediaDevices, browser = globalThis) {
  let active = true;
  let stream;
  const release = () => {
    stream?.getTracks().forEach(track => track.stop());
    if (video.srcObject === stream) video.srcObject = null;
  };
  const stop = () => { active = false; release(); };
  async function start() {
    try {
      if (browser.isSecureContext === false) {
        fail('Live camera access requires HTTPS. Open the secure site address or use Gallery.');
        return;
      }
      const policy = browser.document?.permissionsPolicy || browser.document?.featurePolicy;
      if (policy?.allowsFeature?.('camera') === false) {
        fail('This browser window blocks the camera. Open the site directly in Chrome, Edge or Safari, then allow camera access.');
        return;
      }
      if (!devices?.getUserMedia) {
        fail('Live camera access is unavailable in this browser. Open the site in Chrome, Edge or Safari, or use Gallery.');
        return;
      }
      const source = deviceId ? {deviceId:{exact:deviceId}} : {facingMode:{ideal:'environment'}};
      stream = await devices.getUserMedia({video:{...source,width:{ideal:1920},height:{ideal:1080}},audio:false});
      if (!active) { release(); return; }
      const track = stream.getVideoTracks()[0];
      track.onended = () => {
        if (!active) return;
        stop();
        fail('Camera disconnected. Reconnect it and try again.');
      };
      video.srcObject = stream;
      try { await video.play(); }
      catch {
        if (!active) return;
        stop();
        fail('The camera opened but the live video could not play. Try again or open the site in another browser.');
        return;
      }
      if (!active) return;
      const settings = track.getSettings();
      ready(settings);
      const list = await devices.enumerateDevices?.().catch(() => []);
      if (active && list) ready(settings,list.filter(device => device.kind === 'videoinput'));
    } catch (error) {
      if (!active) return;
      stop();
      fail(cameraMessage(error,browser.top !== browser.self));
    }
  }
  start();
  return stop;
}
