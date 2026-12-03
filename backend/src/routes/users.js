import { Router } from "express";

const router = Router();

let users = [
  {
    id: 1,
    username: "Bala",
    email: "bala@gmail.com",
    phonenumber: "6379293631",
  },
  {
    id: 2,
    username: "Dharun",
    email: "dharun@gmail.com",
    phonenumber: "1234567890",
  },
];

let nextId = 3;

router.get("/", (req, res) => {
  res.json(users);
});

router.get("/:id", (req, res) => {
  const user = users.find((item) => item.id === Number(req.params.id));

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  return res.json(user);
});

router.post("/", (req, res) => {
  const { username, email, phonenumber } = req.body;

  if (!username || !email || !phonenumber) {
    return res.status(400).json({
      message: "Username, email, and phone number are required",
    });
  }

  users = [
    ...users,
    {
      id: nextId++,
      username,
      email,
      phonenumber,
    },
  ];

  return res.status(201).json(users);
});

router.delete("/:id", (req, res) => {
  const id = Number(req.params.id);
  const user = users.find((item) => item.id === id);

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  users = users.filter((item) => item.id !== id);

  return res.json({
    message: "User deleted successfully",
    users,
  });
});

router.put("/:id", (req, res) => {
  const id = Number(req.params.id);
  const existingUser = users.find((item) => item.id === id);

  if (!existingUser) {
    return res.status(404).json({ message: "User not found" });
  }

  const updatedUser = {
    ...existingUser,
    username: req.body.username || existingUser.username,
    email: req.body.email || existingUser.email,
    phonenumber: req.body.phonenumber || existingUser.phonenumber,
  };

  users = users.map((item) => (item.id === id ? updatedUser : item));

  return res.json({
    message: "User updated successfully",
    Updateduser: updatedUser,
  });
});

export default router;