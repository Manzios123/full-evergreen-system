import { hashPassword } from "../backend/src/utils/password";

const password = "test1234";

hashPassword(password).then(hash => {
  console.log(hash);
});
