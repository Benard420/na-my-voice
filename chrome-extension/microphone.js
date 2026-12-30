const say = (h, t, done) => { document.getElementById('h').textContent = h; document.getElementById('t').textContent = t; document.getElementById('b').hidden = !!done };
document.getElementById('b').onclick = async () => {
  try { (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach(t => t.stop()); say('You can record now', 'Close this tab, go back to the panel and press Record.', true) }
  catch (e) { say('The microphone is still off', e.name === 'NotFoundError' ? 'No microphone was found. Plug one in, then try again.' : 'Press the icon at the left of the address bar, allow the microphone, then try again.') }
};
