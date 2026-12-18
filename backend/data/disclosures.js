// What the user is shown before each scan. A snapshot is stored with every consent record.
const { hibpKey, xonEnabled, enzoicKey, enzoicSecret, hudsonRockEnabled, veriphoneKey, ipqsKey } = require('../config/env');
const emailProviders = () => [
  hibpKey && { name: 'Have I Been Pwned', url: 'https://haveibeenpwned.com', receives: 'Your email address' },
  !hibpKey && xonEnabled && { name: 'XposedOrNot', url: 'https://xposedornot.com', receives: 'Your email address' },
  enzoicKey && enzoicSecret && { name: 'Enzoic', url: 'https://www.enzoic.com', receives: 'A SHA-256 hash of your email address (not the address itself)' },
  hudsonRockEnabled && { name: 'Hudson Rock', url: 'https://www.hudsonrock.com/free-tools', receives: 'Your email address' },
].filter(Boolean);
const phoneProviders = () => [
  veriphoneKey && { name: 'Veriphone', url: 'https://veriphone.io', receives: 'Your phone number' },
  ipqsKey && { name: 'IPQualityScore', url: 'https://www.ipqualityscore.com', receives: 'Your phone number' },
].filter(Boolean);
module.exports = {
  VERSION: '1.1', // bumped when the list of possible services changes, so users re-consent
  get: () => ({
    email: {
      title: 'Email breach check',
      checks: 'Whether your email address appears in known public data breaches' + (hudsonRockEnabled ? ', and in logs from info-stealer malware (which steals saved browser logins).' : '.'),
      services: emailProviders(),
      why: 'The breach database can only look up an address it receives.',
      retained: 'Breach names, dates and exposed data categories only (never the leaked values). For malware logs: number of infected devices and the latest date only. Your email is stored in your profile; scan reports show it masked.',
      retention: 'Until you delete the scan, your scan history, or your account.',
    },
    phone: {
      title: 'Phone number check',
      get checks() { return 'Validity, country and line type of your number (checked locally)' + (veriphoneKey ? ', carrier and line type (Veriphone)' : '') + (ipqsKey ? ', and whether the number has spam/fraud reports (IPQualityScore).' : '. No phone reputation source is configured, so exposure is reported as "Unable to verify".'); },
      services: phoneProviders(),
      why: phoneProviders().length ? 'Validation runs on our server; the listed services can only look up a number they receive.' : 'Validation runs on our server using the open-source libphonenumber metadata; nothing leaves the server.',
      retained: 'Validation result, carrier/line type, spam/fraud score and masked number.',
      retention: 'Until you delete the scan, your scan history, or your account.',
    },
    photo: {
      title: 'Photo metadata check',
      checks: 'Hidden EXIF metadata in your photo: GPS location, capture time, camera and device details.',
      services: [],
      why: 'Metadata is read in server memory; the photo is not sent to any third party.',
      retained: 'Only the list of metadata fields found (e.g. "GPS present", camera model). The photo itself is discarded immediately after processing.',
      retention: 'Photo: not retained. Findings: until you delete the scan or your account.',
    },
  }),
};
