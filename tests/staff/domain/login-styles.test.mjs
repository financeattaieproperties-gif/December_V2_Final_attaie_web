import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Admin Login page preserves required auth selectors", () => {
  const loginPath = path.resolve("admin-panel/src/pages/Login.tsx");
  assert.ok(fs.existsSync(loginPath), "admin-panel/src/pages/Login.tsx must exist");

  const code = fs.readFileSync(loginPath, "utf8");
  assert.ok(code.includes('id="admin-login-username"'), "Must preserve #admin-login-username");
  assert.ok(code.includes('id="admin-login-password"'), "Must preserve #admin-login-password");
});

test("Staff Login screen preserves required auth selectors", () => {
  const mainPath = path.resolve("apps/staff/src/components/StaffLoginView.tsx");
  const mainCode = fs.readFileSync(mainPath, "utf8");
  const shellCode = fs.readFileSync(path.resolve("apps/staff/src/main.tsx"), "utf8");
  assert.ok(shellCode.includes('from "./components/StaffLoginView"') && shellCode.includes("<Login"), "Staff shell must compose extracted login view");

  assert.ok(mainCode.includes('id="staff-login-username"'), "Must preserve #staff-login-username");
  assert.ok(mainCode.includes('className="remember-label"'), "Must include Remember me control");
  assert.ok(mainCode.includes('className="forgot-link-btn"'), "Must include Forgot password control");
});
