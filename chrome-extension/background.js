// The recorder opens beside the website you are on. Words you select there can go straight into a script.
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
chrome.runtime.onInstalled.addListener(() => chrome.contextMenus.create({ id: 'read', title: 'Record this in my voice', contexts: ['selection'] }));
chrome.contextMenus.onClicked.addListener((info, tab) => {
  chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => {});       // must come first, while the click still counts
  let from = 'this page'; try { from = new URL(info.pageUrl).hostname.replace(/^www\./, '') } catch {}
  chrome.storage.session.set({ selection: { text: info.selectionText, title: 'From ' + from, at: Date.now() } });
});
