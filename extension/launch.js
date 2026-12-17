'use strict';
chrome.action.onClicked.addListener(async () => {
  const url = chrome.runtime.getURL('web/index.html');
  const [prior] = await chrome.tabs.query({ url });
  if (prior) {
    await chrome.windows.update(prior.windowId, { focused: true });
    await chrome.tabs.update(prior.id, { active: true });
  } else await chrome.tabs.create({ url });
});
