const bcrypt = require('bcryptjs');

const hash = '$2b$12$OBCNgr6XcTNA0O3oszWKR.K2/uW4TIjmeBOBvFgZsEY/bq9tez7om';
const password = 'admin123';

bcrypt.compare(password, hash).then(ok => {
  console.log('OK:', ok);
  console.log('Hash length:', hash.length);
});