import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { CreateUserSchema, UpdateUserSchema } from "../../shared/schemas";
import { listUsers, getUser, createUserAdmin, updateUserAdmin, deleteUser } from "../services/userService";

const router = Router();
router.use(requireAuth);

router.get("/", (_req, res) => {
  res.json(listUsers());
});

router.get("/:id", (req, res) => {
  res.json(getUser(req.params.id as string));
});

router.post("/", requireRole("admin"), (req, res) => {
  const input = CreateUserSchema.parse(req.body);
  res.status(201).json(createUserAdmin(input));
});

router.patch("/:id", requireRole("admin"), (req, res) => {
  const input = UpdateUserSchema.parse(req.body);
  res.json(updateUserAdmin(req.params.id as string, input));
});

router.delete("/:id", requireRole("admin"), (req, res) => {
  deleteUser(req.params.id as string);
  res.status(204).end();
});

export default router;
