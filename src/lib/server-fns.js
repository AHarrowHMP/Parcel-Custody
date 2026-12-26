import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

// Access levels live on a locked User field, so only this server function can
// change them: it checks the caller's own level before touching another account.
export const setStaffRole = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ userId: z.string().min(1), staffRole: z.enum(["Staff", "Supervisor", "Manager"]) }))
  .handler(async ({ data, context }) => {
    if (data.userId === context.user.id) {
      return { ok: false, error: "You cannot change your own access level." };
    }

    const service = context.getBase44().asServiceRole;
    const me = await service.entities.User.get(context.user.id);
    const myRole = me?.staff_role || (me?.role === "admin" ? "Supervisor" : "Staff");

    if (myRole === "Staff") {
      return { ok: false, error: "Only supervisors and managers can change access levels." };
    }
    if (data.staffRole === "Manager" && myRole !== "Manager") {
      return { ok: false, error: "Only a manager can appoint another manager." };
    }

    // The built-in role mirrors supervisor access so the custody records stay writable.
    await service.entities.User.update(data.userId, {
      staff_role: data.staffRole,
      role: data.staffRole === "Staff" ? "user" : "admin",
    });

    return { ok: true };
  });