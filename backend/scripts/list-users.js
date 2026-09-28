const { auth } = require('../config/firebase');

auth.listUsers(50).then((result) => {
  result.users.forEach((u) => {
    console.log(u.uid, '|', u.email);
  });
}).catch((err) => {
  console.error(err);
});
