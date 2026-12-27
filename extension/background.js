// Hobwell quote links for Chrome. Deliberately tiny: no access to the pages you visit, no content scripts, nothing
// injected into WhatsApp Web or Gmail. Chrome hands it only the text you highlight and choose to send, and it opens
// your Hobwell dashboard with that text filled in, where you check it and create the link yourself.

const DASHBOARD = 'https://hobwell.co.uk/trade'
const MAX_TEXT = 2000

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: 'hobwell-quote', title: 'Make a Hobwell quote link', contexts: ['selection'] })
})

chrome.contextMenus.onClicked.addListener(info => {
  if (info.menuItemId !== 'hobwell-quote' || !info.selectionText) return
  const params = new URLSearchParams({ source: 'extension', quote: info.selectionText.slice(0, MAX_TEXT) })
  chrome.tabs.create({ url: `${DASHBOARD}?${params}#quote-links` })
})

chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: `${DASHBOARD}?source=extension#quote-links` })
})
