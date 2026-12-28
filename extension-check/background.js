// Hobwell Contractor Check. Clicking the toolbar icon opens the side panel, and Chrome grants this extension access
// to that one tab (activeTab) so the panel can read it once. It never reads other tabs, unless the person turns on
// "Check pages automatically", which asks Chrome for that permission first.
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {})

chrome.action.onClicked.addListener(tab => {
  if (tab?.id) chrome.runtime.sendMessage({ type: 'check-tab', tabId: tab.id }).catch(() => {})
})
