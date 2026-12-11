export type UserModel = {
  id: string;
  username: string;
  email: string;
  role: "USER" | "WAITER" | "ADMIN";
};
