// src/ResetPassword.jsx
import React, { useEffect, useState } from "react";
import { supabase, updatePasswordTimestamp } from "./supabase";

export default function ResetPassword({
  onComplete,
  requireCurrentPassword = true,
  subtitle,
  onSignOut,
}) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [needsCurrentPassword, setNeedsCurrentPassword] = useState(requireCurrentPassword);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    setNeedsCurrentPassword(requireCurrentPassword);
  }, [requireCurrentPassword]);

  const checkStrength = (pass) => {
    if (!pass) return 0;
    let score = 0;
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[a-z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^a-zA-Z0-9]/.test(pass)) score++;
    return score;
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (needsCurrentPassword && !currentPassword) {
      setError("Please enter your current password.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (checkStrength(password) < 3) {
      setError("Please use a stronger password (mix of uppercase, numbers, or symbols).");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const payload = needsCurrentPassword
        ? { password, current_password: currentPassword }
        : { password };
      const { error: updateErr } = await supabase.auth.updateUser(payload);
      if (updateErr) throw updateErr;

      // Update password_changed_at using the shared helper for consistency
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await updatePasswordTimestamp(user.id);
      }

      setMessage("Password updated successfully! Redirecting...");
      setTimeout(() => {
        if (onComplete) onComplete();
      }, 2000);
    } catch (err) {
      if (err?.message?.toLowerCase().includes("current password required") && !needsCurrentPassword) {
        setNeedsCurrentPassword(true);
      }
      setError(err.message || "Failed to update password.");
    } finally {
      setLoading(false);
    }
  };

  const strength = checkStrength(password);
  const strengthColors = ["#e05a5a", "#e05a5a", "#d4a017", "#2ea043", "#56d364", "#56d364"];
  const strengthLabels = ["Very Weak", "Weak", "Fair", "Good", "Strong", "Very Strong"];
  const labelStyle = {
    display: "block", fontSize: 13, fontWeight: 700, color: "#8b949e",
    marginBottom: 8, letterSpacing: 0.5, textTransform: "uppercase"
  };
  const inputStyle = {
    width: "100%", padding: "14px 16px", borderRadius: 12, border: "1px solid #30363d", background: "#0d1117",
    color: "#e6edf3", fontSize: 15, outline: "none", boxSizing: "border-box", fontFamily: "inherit"
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #0d1f14 0%, #111c18 100%)",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: "'DM Sans', 'Inter', sans-serif", padding: 20
    }}>
      <div style={{
        background: "#16251e", borderRadius: 24, padding: "48px 40px",
        width: "100%", maxWidth: 420, boxShadow: "0 24px 64px rgba(0,0,0,0.4)",
        border: "1px solid rgba(125,212,160,0.1)", textAlign: "center"
      }}>
        <div style={{
          width: 72, height: 72, background: "rgba(45,125,70,0.2)",
          borderRadius: 20, margin: "0 auto 24px", color: "#56d364",
          fontSize: 32, display: "flex", alignItems: "center", justifyContent: "center",
          border: "1px solid rgba(45,125,70,0.4)"
        }}>
          🔑
        </div>
        <h1 style={{ margin: "0 0 8px", color: "#e6edf3", fontSize: 26, fontWeight: 800 }}>New Password</h1>
        <p style={{ color: "#8b949e", fontSize: 15, margin: "0 0 32px", lineHeight: 1.5 }}>
          {subtitle || "Create a secure password for your account."}
        </p>

        {error && (
          <div style={{ background: "rgba(224, 90, 90, 0.15)", border: "1px solid rgba(224, 90, 90, 0.4)", color: "#e05a5a", padding: "12px", borderRadius: 10, fontSize: 13, marginBottom: 20, textAlign: "left" }}>
            {error}
          </div>
        )}
        {message && (
          <div style={{ background: "rgba(45, 125, 70, 0.15)", border: "1px solid rgba(45, 125, 70, 0.4)", color: "#56d364", padding: "12px", borderRadius: 10, fontSize: 13, marginBottom: 20, textAlign: "left" }}>
            {message}
          </div>
        )}

        <form onSubmit={handleUpdatePassword}>
          {needsCurrentPassword && (
            <div style={{ marginBottom: 16, textAlign: "left" }}>
              <label style={labelStyle}>Current Password</label>
              <input
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
                required
                style={inputStyle}
              />
            </div>
          )}

          <div style={{ marginBottom: 16, textAlign: "left" }}>
            <label style={labelStyle}>New Password</label>
            <input type="password" autoComplete="new-password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value.trim())} required minLength={8} style={inputStyle} />
          </div>

          {password.length > 0 && (
            <div style={{ display: "flex", gap: 6, marginBottom: 16, alignItems: "center" }}>
              <div style={{ flex: 1, display: "flex", gap: 4 }}>
                {[1, 2, 3, 4, 5].map(lvl => (
                  <div key={lvl} style={{ height: 4, flex: 1, borderRadius: 2, background: strength >= lvl ? strengthColors[strength] : "#30363d" }} />
                ))}
              </div>
              <div style={{ fontSize: 11, fontWeight: 700, color: strengthColors[strength], width: 70, textAlign: "right" }}>
                {strengthLabels[strength]}
              </div>
            </div>
          )}

          <div style={{ marginBottom: 24, textAlign: "left" }}>
            <label style={labelStyle}>Confirm Password</label>
            <input type="password" autoComplete="new-password" placeholder="••••••••" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value.trim())} required minLength={8} style={inputStyle} />
          </div>

          <button disabled={loading} style={{
            width: "100%", padding: "16px", borderRadius: 12, background: "#238636", color: "#fff",
            fontSize: 16, fontWeight: 800, border: "none", fontFamily: "inherit", cursor: loading ? "not-allowed" : "pointer",
            boxShadow: "0 4px 12px rgba(35,134,54,0.3)", opacity: loading ? 0.7 : 1
          }}>
            {loading ? "Updating..." : "Set New Password"}
          </button>
        </form>

        {onSignOut && (
          <button
            type="button"
            onClick={onSignOut}
            style={{
              marginTop: 18, background: "none", border: "none", color: "#8b949e",
              fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit"
            }}
          >
            Forgot current password? Sign out to reset
          </button>
        )}
      </div>
    </div>
  );
}
