export const protectRoute = (req, res, next) => {
  const auth = typeof req.auth === "function" ? req.auth() : null;
  if (!auth?.isAuthenticated || typeof auth.userId !== "string" || !auth.userId) {
    return res.status(401).json({ message: "Unauthorized - you must be logged in" });
  }
  next();
};
