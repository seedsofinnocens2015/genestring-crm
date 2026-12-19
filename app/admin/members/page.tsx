"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import {
  Users,
  UserPlus,
  Shield,
  User,
  Mail,
  Phone,
  Calendar,
  CheckCircle,
  Sparkles,
  FileSpreadsheet,
  Megaphone,
} from "lucide-react";
import AdminSidebar from "@/app/components/AdminSidebar";
import Footer from "@/app/components/Footer";
import {
  clearAllCrmCache,
  getCachedAuthUser,
  getCachedMembers,
  setCachedAuthUser,
  setCachedMembers,
} from "@/lib/leadsCache";

const AddMemberModal = dynamic(() => import("@/app/components/AddMemberModal"), {
  ssr: false,
});

export default function AdminMembersPage() {
  const router = useRouter();
  const cachedUser = typeof window !== "undefined" ? getCachedAuthUser() : null;
  const cachedMembers = typeof window !== "undefined" ? getCachedMembers() : null;
  const [user, setUser] = useState<any>(() => cachedUser);
  const [members, setMembers] = useState<any[]>(() => cachedMembers || []);
  const [loading, setLoading] = useState(() => !(cachedUser && cachedMembers));
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filterRole, setFilterRole] = useState<string>("all");
  const [toastMessage, setToastMessage] = useState("");

  const fetchSessionAndMembers = async () => {
    try {
      const [meRes, membersRes] = await Promise.all([
        fetch("/api/auth/me"),
        fetch("/api/admin/members", { cache: "no-store" }),
      ]);
      if (!meRes.ok) {
        router.push("/admin/login");
        return;
      }
      const meData = await meRes.json();
      if (!meData.user || meData.user.role !== "admin") {
        router.push("/admin/login");
        return;
      }
      setUser(meData.user);
      setCachedAuthUser(meData.user);

      if (membersRes.ok) {
        const memData = await membersRes.json();
        const loaded = memData.members || [];
        setMembers(loaded);
        setCachedMembers(loaded);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessionAndMembers();
  }, []);

  const handleLogout = async () => {
    clearAllCrmCache();
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
  };

  const handleMemberAdded = (newMember: any) => {
    setMembers((prev) => {
      const next = [newMember, ...prev];
      setCachedMembers(next);
      return next;
    });
    setToastMessage(`${newMember.name} has been added successfully!`);
    setTimeout(() => setToastMessage(""), 4000);
  };

  const handleMemberUpdated = (updatedMember: any) => {
    setMembers((prev) => {
      const next = prev.map((m) => (m._id === updatedMember._id ? updatedMember : m));
      setCachedMembers(next);
      return next;
    });
    setToastMessage(`${updatedMember.name}'s status has been updated!`);
    setTimeout(() => setToastMessage(""), 4000);
  };

  const handleRowClick = (member: any) => {
    router.push(`/admin/members/${member._id}`);
  };

  const [togglingId, setTogglingId] = useState<string | null>(null);

  const handleDirectToggleStatus = async (
    e: React.MouseEvent,
    member: any
  ) => {
    e.stopPropagation(); // Don't open the modal when clicking the toggle
    const nextStatus = member.status === "inactive" ? "active" : "inactive";
    setTogglingId(member._id);

    try {
      const res = await fetch(`/api/admin/members/${member._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = await res.json();
      if (res.ok && data.member) {
        setMembers((prev) =>
          prev.map((m) => (m._id === member._id ? data.member : m))
        );
        setToastMessage(
          `${member.name} is now ${nextStatus === "active" ? "Active" : "Inactive"}`
        );
        setTimeout(() => setToastMessage(""), 3000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setTogglingId(null);
    }
  };

  const filteredMembers = members.filter((member) => {
    if (filterRole === "all") return true;
    return member.role === filterRole;
  });

  const teamLeaderCount = members.filter((m) => m.role === "team_leader").length;
  const agentCount = members.filter((m) => m.role === "agent").length;
  const misCount = members.filter((m) => m.role === "mis").length;
  const marketingCount = members.filter((m) => m.role === "marketing").length;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-[#2A7146]/30 border-t-[#2A7146] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-black flex">
      {/* Sidebar with All Members tab */}
      <AdminSidebar user={user} onLogout={handleLogout} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-slate-200 bg-white/90 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#2A7146]" />
            <h1 className="text-base font-bold text-black">All Members</h1>
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="py-2 px-4 bg-[#2A7146] hover:bg-[#235e3a] text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-md shadow-[#2A7146]/25 transition-all active:scale-95 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add Member</span>
          </button>
        </header>

        <main className="p-6 sm:p-8 space-y-6 w-full">
          {/* Toast Notification */}
          {toastMessage && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center gap-3 animate-in fade-in slide-in-from-top-2 font-medium">
              <CheckCircle className="w-5 h-5 shrink-0 text-emerald-600" />
              <span className="text-sm">{toastMessage}</span>
            </div>
          )}

          {/* Quick Counter Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-center justify-between shadow-xs">
              <div>
                <p className="text-[11px] font-bold text-gray-600 uppercase tracking-wider">
                  Total Staff
                </p>
                <h4 className="text-2xl font-extrabold text-black mt-0.5 font-mono">
                  {members.length}
                </h4>
              </div>
              <div className="p-2.5 bg-[#2A7146]/10 text-[#2A7146] rounded-lg">
                <Users className="w-5 h-5" />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-center justify-between shadow-xs">
              <div>
                <p className="text-[11px] font-bold text-gray-600 uppercase tracking-wider">
                  Team Leaders
                </p>
                <h4 className="text-2xl font-extrabold text-[#2A7146] mt-0.5 font-mono">
                  {teamLeaderCount}
                </h4>
              </div>
              <div className="p-2.5 bg-[#2A7146]/10 text-[#2A7146] rounded-lg">
                <Shield className="w-5 h-5" />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-center justify-between shadow-xs">
              <div>
                <p className="text-[11px] font-bold text-gray-600 uppercase tracking-wider">
                  Agents
                </p>
                <h4 className="text-2xl font-extrabold text-emerald-700 mt-0.5 font-mono">
                  {agentCount}
                </h4>
              </div>
              <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-lg">
                <User className="w-5 h-5" />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-center justify-between shadow-xs">
              <div>
                <p className="text-[11px] font-bold text-gray-600 uppercase tracking-wider">
                  MIS Members
                </p>
                <h4 className="text-2xl font-extrabold text-sky-700 mt-0.5 font-mono">
                  {misCount}
                </h4>
              </div>
              <div className="p-2.5 bg-sky-50 text-sky-700 rounded-lg">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-center justify-between shadow-xs">
              <div>
                <p className="text-[11px] font-bold text-gray-600 uppercase tracking-wider">
                  Marketing
                </p>
                <h4 className="text-2xl font-extrabold text-violet-700 mt-0.5 font-mono">
                  {marketingCount}
                </h4>
              </div>
              <div className="p-2.5 bg-violet-50 text-violet-700 rounded-lg">
                <Megaphone className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Staff & Team Members Table Container */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-black">Staff & Team Members</h2>
                <p className="text-xs text-gray-600 mt-0.5">
                  Full list of active Team Leaders, Agents, and MIS members
                </p>
              </div>

              {/* Filter tabs */}
              <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold">
                <button
                  onClick={() => setFilterRole("all")}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    filterRole === "all"
                      ? "bg-[#2A7146] text-white shadow-xs font-bold"
                      : "text-black hover:text-black"
                  }`}
                >
                  All ({members.length})
                </button>
                <button
                  onClick={() => setFilterRole("team_leader")}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    filterRole === "team_leader"
                      ? "bg-[#2A7146] text-white shadow-xs font-bold"
                      : "text-black hover:text-black"
                  }`}
                >
                  Leaders ({teamLeaderCount})
                </button>
                <button
                  onClick={() => setFilterRole("agent")}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    filterRole === "agent"
                      ? "bg-[#2A7146] text-white shadow-xs font-bold"
                      : "text-black hover:text-black"
                  }`}
                >
                  Agents ({agentCount})
                </button>
                <button
                  onClick={() => setFilterRole("mis")}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    filterRole === "mis"
                      ? "bg-[#2A7146] text-white shadow-xs font-bold"
                      : "text-black hover:text-black"
                  }`}
                >
                  MIS ({misCount})
                </button>
                <button
                  onClick={() => setFilterRole("marketing")}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    filterRole === "marketing"
                      ? "bg-[#2A7146] text-white shadow-xs font-bold"
                      : "text-black hover:text-black"
                  }`}
                >
                  Marketing ({marketingCount})
                </button>
              </div>
            </div>

            {/* Members Table */}
            {filteredMembers.length === 0 ? (
              <div className="py-16 text-center">
                <Users className="w-12 h-12 text-gray-500 mx-auto mb-3" />
                <h3 className="text-base font-bold text-black">
                  No members added yet
                </h3>
                <p className="text-xs text-gray-600 max-w-sm mx-auto mt-1 mb-5 font-normal">
                  Click on "Add Member" button to add a new Team Leader or Agent.
                </p>
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#2A7146] text-white rounded-xl text-xs font-bold hover:bg-[#235e3a] transition-all shadow-md shadow-[#2A7146]/25 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  Add Member
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-black">
                  <thead className="bg-slate-50 text-black text-xs uppercase tracking-wider border-b border-slate-200 font-bold">
                    <tr>
                      <th scope="col" className="px-6 py-3.5 font-bold">
                        Member Info
                      </th>
                      <th scope="col" className="px-6 py-3.5 font-bold">
                        Role
                      </th>
                      <th scope="col" className="px-6 py-3.5 font-bold">
                        Mobile Number
                      </th>
                      <th scope="col" className="px-6 py-3.5 font-bold">
                        Joined Date
                      </th>
                      <th scope="col" className="px-6 py-3.5 font-bold text-right">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredMembers.map((member) => (
                      <tr
                        key={member._id}
                        onClick={() => handleRowClick(member)}
                        className="hover:bg-slate-50 cursor-pointer transition-colors group"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 transition-transform group-hover:scale-105 ${
                                member.role === "team_leader"
                                  ? "bg-[#2A7146]/10 text-[#2A7146] border border-[#2A7146]/20"
                                  : member.role === "mis"
                                  ? "bg-sky-50 text-sky-700 border border-sky-200"
                                  : member.role === "marketing"
                                  ? "bg-violet-50 text-violet-700 border border-violet-200"
                                  : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              }`}
                            >
                              {member.name ? member.name.charAt(0).toUpperCase() : "U"}
                            </div>
                            <div>
                              <div className="font-bold text-black group-hover:text-[#2A7146] transition-colors">
                                {member.name}
                              </div>
                              <div className="text-xs text-gray-600 flex items-center gap-1 mt-0.5">
                                <Mail className="w-3 h-3 text-gray-500" />
                                {member.email}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          {member.role === "team_leader" ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#2A7146]/10 text-[#2A7146] border border-[#2A7146]/20">
                              <Shield className="w-3.5 h-3.5" />
                              Team Leader
                            </span>
                          ) : member.role === "mis" ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200">
                              <FileSpreadsheet className="w-3.5 h-3.5" />
                              MIS
                            </span>
                          ) : member.role === "marketing" ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-violet-50 text-violet-700 border border-violet-200">
                              <Megaphone className="w-3.5 h-3.5" />
                              Marketing
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <User className="w-3.5 h-3.5" />
                              Agent
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5 text-xs text-black font-mono font-medium">
                            <Phone className="w-3.5 h-3.5 text-gray-500" />
                            {member.mobile || "N/A"}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-xs text-gray-600">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-gray-500" />
                            {member.createdAt
                              ? new Date(member.createdAt).toLocaleDateString()
                              : "Recent"}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="inline-flex items-center gap-3">
                            <span
                              className={`text-[11px] font-bold ${
                                member.status === "inactive"
                                  ? "text-rose-600"
                                  : "text-emerald-700"
                              }`}
                            >
                              {member.status === "inactive" ? "Inactive" : "Active"}
                            </span>

                            {/* Direct Switch Toggle Button */}
                            <button
                              type="button"
                              title={
                                member.status === "inactive"
                                  ? "Click to Activate"
                                  : "Click to Deactivate"
                              }
                              disabled={togglingId === member._id}
                              onClick={(e) => handleDirectToggleStatus(e, member)}
                              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#2A7146] focus:ring-offset-2 focus:ring-offset-white ${
                                member.status === "inactive"
                                  ? "bg-slate-300"
                                  : "bg-emerald-500"
                              } ${
                                togglingId === member._id
                                  ? "opacity-60 cursor-not-allowed"
                                  : ""
                              }`}
                            >
                              <span
                                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                                  member.status === "inactive"
                                    ? "translate-x-0"
                                    : "translate-x-5"
                                }`}
                              />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
        <Footer />
      </div>

      {/* Add Member Modal */}
      <AddMemberModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onMemberAdded={handleMemberAdded}
      />
    </div>
  );
}
