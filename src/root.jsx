// src/Root.jsx
import { useState, useEffect } from "react";
import { supabase, signOut } from "./supabase";
import SignIn from "./SignIn";
import ResetPassword from "./ResetPassword";
import ChamaApp from "./chama-system";

export default function Root() {
  const [session, setSession] = useState(undefined);
  const [passwordResetMode, setPasswordResetMode] = useState(null); // null | "recovery" | "expired"

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      setSession(session);
      if (event === "PASSWORD_RECOVERY") {
        setPasswordResetMode("recovery");
      } else if (event === "SIGNED_OUT" || !session) {
        setPasswordResetMode(null);
      } else if (session?.user && event !== "USER_UPDATED") {
        checkPasswordExpiration(session.user.id);
      }
    });

    // Initial check if session exists
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.user) checkPasswordExpiration(session.user.id);
    });

    return () => subscription.unsubscribe();
  }, []);

  const checkPasswordExpiration = async (userId) => {
    try {
      const { data: member } = await supabase
        .from("members")
        .select("password_changed_at")
        .eq("auth_id", userId)
        .maybeSingle();
      
      if (member && member.password_changed_at) {
        const lastChanged = new Date(member.password_changed_at);
        const ninetyDaysAgo = new Date();
        ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
        
        if (lastChanged < ninetyDaysAgo) {
          setPasswordResetMode((prev) => (prev === "recovery" ? "recovery" : "expired"));
        }
      }
    } catch (err) {
      console.warn("Could not check password expiration:", err);
    }
  };

  if (session === undefined) {
    return (
      <div style={{
        minHeight: "100vh", background: "#0d1f14",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: "'DM Sans', sans-serif", color: "#7a9e8a", fontSize: 18,
      }}>
        🌿 Loading ChamaHive…
      </div>
    );
  }

  if (passwordResetMode) {
    const isRecovery = passwordResetMode === "recovery";
    return (
      <ResetPassword
        requireCurrentPassword={!isRecovery}
        subtitle={
          isRecovery
            ? "Create a secure password for your account."
            : "Your password has expired. Enter your current password and choose a new one."
        }
        onSignOut={isRecovery ? undefined : signOut}
        onComplete={() => setPasswordResetMode(null)}
      />
    );
  }

  if (!session) {
    return <SignIn onSignedIn={() => {}} />;
  }

  return <ChamaApp session={session} />;
}