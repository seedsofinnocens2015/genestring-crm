"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { prefetchTabResources } from "@/lib/leadsCache";
import {
  LayoutDashboard,
  Users,
  FolderKanban,
  LogOut,
  Building2,
  ChevronRight,
  ShieldCheck,
  X,
  Mail,
  Phone,
  Calendar,
  Shield,
  UserCheck,
  FileEdit,
} from "lucide-react";

interface TeamLeaderSidebarProps {
  user: any;
  onLogout: () => void;
}

export default function TeamLeaderSidebar({ user, onLogout }: TeamLeaderSidebarProps) {
  const pathname = usePathname();
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  const navItems = [
    {
      name: "Dashboard",
      href: "/team-leader/dashboard",
      icon: LayoutDashboard,
    },
    {
      name: "All Leads",
      href: "/team-leader/leads",
      icon: FolderKanban,
    },
    {
      name: "All Members",
      href: "/team-leader/members",
      icon: Users,
    },
    {
      name: "Edit Form",
      href: "/team-leader/form-builder",
      icon: FileEdit,
    },
  ];

  return (
    <>
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col justify-between shrink-0 h-screen sticky top-0 overflow-y-auto z-30 shadow-sm">
        {/* Brand & Navigation */}
        <div>
          {/* Header */}
          <div className="h-16 px-6 border-b border-slate-200 flex items-center gap-3 bg-white">
          <Image src="/logo.svg" alt="Surgical CRM Logo" width={150} height={38} priority className="h-15 w-auto" />
          </div>

          {/* Menu list */}
          <div className="p-4 space-y-1.5">
            <div className="px-3 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Main Menu
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onMouseEnter={() => prefetchTabResources(item.href)}
                  onFocus={() => prefetchTabResources(item.href)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    isActive
                      ? "bg-[#2A7146] text-white shadow-md shadow-[#2A7146]/25"
                      : "text-slate-700 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 ${
                        isActive ? "text-white" : "text-slate-500"
                      }`}
                    />
                    <span>{item.name}</span>
                  </div>
                  {isActive && <ChevronRight className="w-4 h-4 text-white/80" />}
                </Link>
              );
            })}
          </div>
        </div>

        {/* User profile button (Clickable to open profile popup) */}
        <div className="p-4 border-t border-slate-200 bg-white">
          <button
            type="button"
            onClick={() => setIsProfileModalOpen(true)}
            className="w-full p-3 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 hover:border-slate-300 transition-all flex items-center gap-3 text-left group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-[#2A7146]/10 text-[#2A7146] border border-[#2A7146]/20 flex items-center justify-center font-bold text-sm uppercase group-hover:bg-[#2A7146] group-hover:text-white transition-all shrink-0">
              {user?.name ? user.name.charAt(0) : "T"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-s font-bold text-slate-900 truncate group-hover:text-[#2A7146] transition-colors">
                {user?.name || "Team Leader"}
              </p>
              <span className="text-[12px] text-slate-500 block mt-0.5">
                Team Leader Panel
              </span>
            </div>
          </button>
        </div>
      </aside>

      {/* Profile Details Modal */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-2xl p-6 sm:p-7 text-slate-900">
            {/* Close Button */}
            <button
              onClick={() => setIsProfileModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Profile Header */}
            <div className="flex items-center gap-4 mb-6">
              <div className="w-14 h-14 rounded-2xl bg-[#2A7146]/10 text-[#2A7146] border border-[#2A7146]/20 flex items-center justify-center font-extrabold text-2xl uppercase shadow-md shadow-[#2A7146]/10 shrink-0">
                {user?.name ? user.name.charAt(0) : "T"}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-bold text-slate-900 leading-tight">
                  {user?.name || "Team Leader"}
                </h3>
                <span className="inline-flex items-center gap-1.5 mt-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#2A7146]/10 text-[#2A7146] border border-[#2A7146]/20">
                  <Shield className="w-3 h-3" />
                  Team Leader
                </span>
              </div>
            </div>

            {/* Profile Details List */}
            <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200 mb-6 text-xs sm:text-sm">
              <div className="flex items-center justify-between py-1.5 border-b border-slate-200">
                <span className="text-slate-500 flex items-center gap-2 shrink-0">
                  <UserCheck className="w-4 h-4 text-[#2A7146]" />
                  Full Name
                </span>
                <span className="font-bold text-slate-900 text-right ml-4">
                  {user?.name || "N/A"}
                </span>
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-slate-200">
                <span className="text-slate-500 flex items-center gap-2 shrink-0">
                  <Mail className="w-4 h-4 text-[#2A7146]" />
                  Email
                </span>
                <span className="font-semibold text-slate-800 text-right ml-4 break-all select-all">
                  {user?.email || "N/A"}
                </span>
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-slate-200">
                <span className="text-slate-500 flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#2A7146]" />
                  Mobile
                </span>
                <span className="font-semibold text-slate-800 text-right">
                  {user?.mobile || "Not specified"}
                </span>
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-slate-200">
                <span className="text-slate-500 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#2A7146]" />
                  Role
                </span>
                <span className="font-bold text-[#2A7146] uppercase tracking-wider text-[11px]">
                  {user?.role || "team_leader"}
                </span>
              </div>

              <div className="flex items-center justify-between py-1.5">
                <span className="text-slate-500 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#2A7146]" />
                  Member Since
                </span>
                <span className="font-semibold text-slate-800 text-right">
                  {user?.createdAt
                    ? new Date(user.createdAt).toLocaleDateString()
                    : "Active"}
                </span>
              </div>
            </div>

            {/* Sign Out Button inside Popup */}
            <button
              onClick={() => {
                setIsProfileModalOpen(false);
                onLogout();
              }}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-[#2A7146] hover:bg-[#235e3a] text-white font-semibold rounded-xl text-sm transition-all shadow-md shadow-[#2A7146]/25 active:scale-95 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
