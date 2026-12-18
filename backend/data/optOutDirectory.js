// Official opt-out / privacy pages for supported sites. Verify links periodically; sites change them.
module.exports = {
  spokeo: { site: 'Spokeo', domain: 'spokeo.com', optOutUrl: 'https://www.spokeo.com/optout', method: 'web_form', steps: ['Open the opt-out page', 'Paste the URL of your listing', 'Enter an email to receive the confirmation link', 'Click the link in the confirmation email'] },
  whitepages: { site: 'Whitepages', domain: 'whitepages.com', optOutUrl: 'https://www.whitepages.com/suppression-requests', method: 'web_form', steps: ['Open the suppression page', 'Paste your listing URL', 'Verify by phone call as instructed'] },
  beenverified: { site: 'BeenVerified', domain: 'beenverified.com', optOutUrl: 'https://www.beenverified.com/app/optout/search', method: 'web_form', steps: ['Search for your record', 'Select it and enter your email', 'Confirm via the email link'] },
  truecaller: { site: 'Truecaller', domain: 'truecaller.com', optOutUrl: 'https://www.truecaller.com/unlisting', method: 'web_form', steps: ['Open the unlisting page', 'Enter your number with country code', 'Complete the verification and submit'] },
  radaris: { site: 'Radaris', domain: 'radaris.com', optOutUrl: 'https://radaris.com/control/privacy', method: 'web_form', steps: ['Find your profile', 'Use the "Control Information" option', 'Follow the verification steps'] },
  intelius: { site: 'Intelius / PeopleConnect', domain: 'intelius.com', optOutUrl: 'https://suppression.peopleconnect.us/login', method: 'web_form', steps: ['Sign in with your email', 'Search for your record', 'Request suppression'] },
};
module.exports.findByUrl = (url = '') => {
  let host = ''; try { host = new URL(url).hostname.replace(/^www\./, ''); } catch { return null; }
  return Object.entries(module.exports).find(([, v]) => v.domain && (host === v.domain || host.endsWith('.' + v.domain)))?.[0] || null;
};
