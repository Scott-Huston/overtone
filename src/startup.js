'use strict';
// Classic deferred scripts keep the instrument usable both on Pages and
// when someone opens index.html in a local checkout.
const samples = {};
{
  const cover = document.getElementById('startup');
  const progress = cover.querySelector('progress');
  let failed = false;
  function handleError(event) {
    if (event instanceof ErrorEvent || event.target instanceof HTMLScriptElement) failed = true;
  }
  function onBank(event) {
    if (event.target instanceof HTMLScriptElement && event.target.hasAttribute('data-bank')) progress.value++;
  }
  function waitForSounds(event) {
    if (!event.metaKey && !event.ctrlKey) event.stopImmediatePropagation();
  }
  window.addEventListener('error', handleError, true);
  window.addEventListener('load', onBank, true);
  window.addEventListener('keydown', waitForSounds, true);
  document.addEventListener('DOMContentLoaded', () => {
    window.removeEventListener('error', handleError, true);
    window.removeEventListener('load', onBank, true);
    if (failed || Object.keys(samples).length + 1 !== progress.max || typeof etherFrames === 'undefined') {
      document.getElementById('loadMessage').textContent = 'Some of the instruments failed to load.';
      progress.hidden = true;
      cover.querySelector('a').hidden = false;
      return;
    }
    window.removeEventListener('keydown', waitForSounds, true);
    document.querySelector('main').removeAttribute('inert');
    cover.remove();
  }, {once:true});
}
