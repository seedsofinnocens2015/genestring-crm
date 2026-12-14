"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Shield, Eye, EyeOff, AlertCircle } from "lucide-react";
import Footer from "@/app/components/Footer";

function TeamLeaderLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function checkExistingAuth() {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const data = await res.json();
          if (data?.user?.status === "active") {
            if (data.user.role === "team_leader") {
              router.replace("/team-leader/dashboard");
              return;
            } else {
              setError(`You are currently logged in as ${data.user.name} (${data.user.role}). Please sign in with a Team Leader account or logout to switch panels.`);
            }
          }
        }
      } catch (err) {
        // ignore
      } finally {
        setCheckingAuth(false);
      }
    }
    checkExistingAuth();
  }, [router]);

  useEffect(() => {
    const errorParam = searchParams.get("error");
    if (errorParam === "deactivated") {
      setError("Invalid user. Your account has been deactivated by the administrator.");
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, requiredRole: "team_leader" }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Login failed");
      }

      router.push("/team-leader/dashboard");
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  if (checkingAuth) {
    return (
      <div className="bg-white border border-slate-200 py-16 px-6 shadow-xl rounded-2xl sm:px-10 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-[#2A7146]/30 border-t-[#2A7146] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 py-8 px-6 shadow-xl rounded-2xl sm:px-10">
      {error && (
        <div className="mb-6 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      <form className="space-y-5" onSubmit={handleSubmit}>
        <div>
          <label
            htmlFor="email"
            className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2"
          >
            Team Leader Email
          </label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="leader@surgicalcrm.com"
            className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2A7146] focus:border-[#2A7146] transition-all text-sm font-medium"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2"
          >
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2A7146] focus:border-[#2A7146] transition-all text-sm pr-11 font-medium"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 px-4 bg-[#2A7146] hover:bg-[#235e3a] text-white font-bold rounded-xl text-sm transition-all duration-200 shadow-md shadow-[#2A7146]/25 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer active:scale-95"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            "Sign In as Team Leader"
          )}
        </button>
      </form>

      <div className="mt-6 pt-6 border-t border-slate-200 text-center space-y-2">
        <p className="text-xs text-slate-600">
          Need to login to another panel?
        </p>
        <div className="flex justify-center gap-4 text-xs font-semibold">
          <Link
            href="/agent/login"
            className="text-[#2A7146] hover:text-[#235e3a] transition-colors"
          >
            Agent Login
          </Link>
          <span className="text-slate-300">•</span>
          <Link
            href="/admin/login"
            className="text-[#2A7146] hover:text-[#235e3a] transition-colors"
          >
            Admin Login
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function TeamLeaderLoginPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between pt-12">
      <div className="flex-1 flex flex-col justify-center py-6 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#2A7146]/10 text-[#2A7146] border border-[#2A7146]/20 mb-4 shadow-md shadow-[#2A7146]/10">
            <Shield className="w-8 h-8" />
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Team Leader Portal
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Sign in to access your Team Leader dashboard
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <Suspense
            fallback={
              <div className="bg-white border border-slate-200 p-8 rounded-2xl text-center text-slate-600 shadow-md">
                Loading...
              </div>
            }
          >
            <TeamLeaderLoginForm />
          </Suspense>
        </div>
      </div>
      <Footer />
    </div>
  );
}
