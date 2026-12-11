import { Router } from "express";
import mongoose from "mongoose";
import Workspace from "../models/Workspace.js";
import Map from "../models/wsUserMap.js";
import User from "../models/User.js";

const router = Router();

const hasMembership = (workspaceId, userId) =>
  Map.exists({ workspaceId, userId });

router.get("/", async (req, res) => {
  try {
    const memberships = await Map.find({ userId: req.user.userId })
      .populate({ path: "workspaceId", select: "name userId createdAt" })
      .lean();

    return res.json(
      memberships
        .filter((membership) => membership.workspaceId)
        .map((membership) => ({
          ...membership.workspaceId,
          role: membership.role,
        }))
    );
  } catch (error) {
    console.error("Could not load workspaces:", error.message);
    return res.status(500).json({ message: "Unable to load workspaces." });
  }
});

router.post("/", async (req, res) => {
  const name = req.body?.name;
  if (typeof name !== "string" || !name.trim() || name.trim().length > 80) {
    return res.status(400).json({
      message: "Workspace name must be between 1 and 80 characters.",
    });
  }

  try {
    const workspace = await Workspace.create({
      name: name.trim(),
      userId: req.user.userId,
    });
    const membership = await Map.create({
      userId: req.user.userId,
      workspaceId: workspace._id,
      role: "admin",
    });
    const workspaceHandler = req.app.get("workspaceHandler");
    await workspaceHandler.joinRoom(req.user.userId, workspace._id);

    return res.status(201).json({
      message: "Workspace created.",
      workspace: {
        _id: workspace._id,
        name: workspace.name,
        userId: workspace.userId,
        createdAt: workspace.createdAt,
        role: membership.role,
      },
    });
  } catch (error) {
    console.error("Could not create workspace:", error.message);
    return res.status(500).json({ message: "Unable to create workspace." });
  }
});

router.get("/:workspaceId", async (req, res) => {
  const { workspaceId } = req.params;
  if (!mongoose.isValidObjectId(workspaceId)) {
    return res.status(400).json({ message: "Invalid workspace ID." });
  }

  try {
    const membership = await Map.findOne({
      workspaceId,
      userId: req.user.userId,
    });
    if (!membership) {
      return res.status(403).json({ message: "You are not a member of this workspace." });
    }

    const workspace = await Workspace.findById(workspaceId)
      .select("name userId createdAt")
      .lean();
    if (!workspace) {
      return res.status(404).json({ message: "Workspace not found." });
    }

    const members = await Map.find({ workspaceId })
      .populate({ path: "userId", select: "name email" })
      .lean();

    return res.json({
      ...workspace,
      role: membership.role,
      members: members
        .filter((item) => item.userId)
        .map((item) => ({
          _id: item.userId._id,
          name: item.userId.name,
          email: item.userId.email,
          role: item.role,
        })),
    });
  } catch (error) {
    console.error("Could not load workspace details:", error.message);
    return res.status(500).json({ message: "Unable to load workspace details." });
  }
});

router.post(
  ["/:workspaceId/members", "/addUser/:workspaceId"],
  async (req, res) => {
    const { workspaceId } = req.params;
    const email = req.body?.email ?? req.body?.content?.email;
    if (!mongoose.isValidObjectId(workspaceId)) {
      return res.status(400).json({ message: "Invalid workspace ID." });
    }
    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({ message: "Member email is required." });
    }

    try {
      const currentMembership = await Map.findOne({
        workspaceId,
        userId: req.user.userId,
      });
      if (!currentMembership || currentMembership.role !== "admin") {
        return res.status(403).json({ message: "Only workspace admins can invite members." });
      }

      const user = await User.findOne({ email: email.trim().toLowerCase() })
        .select("name email")
        .lean();
      if (!user) {
        return res.status(404).json({ message: "No account exists for that email." });
      }

      const existingMembership = await hasMembership(workspaceId, user._id);
      if (existingMembership) {
        return res.status(409).json({ message: "This user is already a workspace member." });
      }

      const membership = await Map.create({
        userId: user._id,
        workspaceId,
        role: "member",
      });
      const member = {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: membership.role,
      };
      const socketHandler = req.app.get("socketHandler");
      socketHandler?.emitToWorkspace(workspaceId, "workspace:member-added", {
        workspaceId,
        member,
      });
      socketHandler?.emitToUser(user._id, "workspace:invited", { workspaceId });

      return res.status(201).json({
        message: "Member added to workspace.",
        member,
      });
    } catch (error) {
      console.error("Could not add workspace member:", error.message);
      return res.status(500).json({ message: "Unable to add workspace member." });
    }
  }
);

export default router;