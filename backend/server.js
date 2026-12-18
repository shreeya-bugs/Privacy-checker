const { port, mongoUri } = require('./config/env');
const connect = require('./config/db');
const app = require('./app');
connect(mongoUri).then(() => { if (require('./config/env').removalJobsEnabled) require('./services/removalJobs').start(); app.listen(port, () => console.log(`API on http://localhost:${port}`)); }).catch(e => { console.error('Startup failed:', e.message); process.exit(1); });
