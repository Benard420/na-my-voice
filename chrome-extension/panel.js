// What the recorder does differently inside the extension: it takes the words you selected, and asks for the microphone in a tab.
{
  // One line for each sentence. Very short ones join the next, so "No." is not a recording of its own.
  const lines = text => { const out = []; for (const { segment } of new Intl.Segmenter(undefined, { granularity: 'sentence' }).segment(text.replace(/\s+/g, ' ').trim())) { const s = segment.trim(); if (!s) continue; if (out.length && out.at(-1).length < 12) out[out.length - 1] += ' ' + s; else out.push(s) } return out.join('\n') };
  let add; const take = async () => { const { selection } = await chrome.storage.session.get('selection'); if (!selection || !add) return; await chrome.storage.session.remove('selection'); add(selection.title, lines(selection.text)) };
  chrome.storage.session.onChanged.addListener(c => { if (c.selection?.newValue) take() });
  window.recorderHost = {
    ready(api) { add = api.add; take() },
    // Chrome does not show its microphone question in a side panel, so a small page asks once. After that the panel can record.
    refused(e) { if (e.name !== 'NotAllowedError') return; chrome.tabs.create({ url: 'microphone.html' }); return 'Allow the microphone in the tab that just opened, then press Record again.' }
  };
}
