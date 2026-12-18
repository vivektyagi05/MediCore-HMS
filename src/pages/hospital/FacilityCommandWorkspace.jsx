import { useEffect, useState } from "react";
import { Building2, BedDouble, Layers, Plus, RefreshCw, ShieldCheck, UserPlus } from "lucide-react";
import { hospitalApi } from "../../api/hospitalApi";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import OccupancyGauge from "../../components/ui/OccupancyGauge";
import EmptyState from "../../components/shared/EmptyState";
import FacilityLayoutEditor from "../../components/hospital/FacilityLayoutEditor";

const BED_STATUS_STYLE = {
  available: "border-emerald-200 bg-emerald-50 text-emerald-800",
  occupied: "border-navy-700/20 bg-navy-950 text-white",
  reserved: "border-royal-500/30 bg-royal-50 text-royal-700",
  cleaning: "border-amber-200 bg-amber-50 text-amber-800",
  maintenance: "border-rose-200 bg-rose-50 text-rose-800",
};

export default function FacilityCommandWorkspace() {
  const [hospitals, setHospitals] = useState([]);
  const [selectedHospitalId, setSelectedHospitalId] = useState("");
  const [tree, setTree] = useState(null);
  const [memberships, setMemberships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [newHospital, setNewHospital] = useState({ name: "", code: "", slug: "", city: "" });
  const [newFacility, setNewFacility] = useState({ name: "", code: "", floorsCount: 4 });
  const [newRoom, setNewRoom] = useState({ departmentId: "", wardId: "", roomNumber: "", name: "", roomType: "inpatient_ward", floorNumber: 2, capacity: 2 });
  const [newBed, setNewBed] = useState({ roomId: "", bedNumber: "", bedType: "electric_fowler" });
  const [staffForm, setStaffForm] = useState({ userId: "", facilityRole: "front_desk", facilityId: "", isPrimary: true });
  const [feedback, setFeedback] = useState("");

  const loadHospitals = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await hospitalApi.getHospitals();
      const list = res.data || [];
      setHospitals(list);
      if (list.length > 0 && !selectedHospitalId) {
        setSelectedHospitalId(list[0]._id);
      }
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to load hospitals");
    } finally {
      setLoading(false);
    }
  };

  const loadTree = async (hospId) => {
    if (!hospId) return;
    setLoading(true);
    try {
      const [treeRes, staffRes] = await Promise.all([
        hospitalApi.getHospitalTree(hospId),
        hospitalApi.getStaffMemberships({ hospitalId: hospId }),
      ]);
      setTree(treeRes.data);
      setMemberships(staffRes.data || []);
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to load hospital hierarchy");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadHospitals(); }, []);
  useEffect(() => { if (selectedHospitalId) loadTree(selectedHospitalId); }, [selectedHospitalId]);

  const beds = tree?.beds || [];
  const occupiedCount = beds.filter((b) => b.occupancyStatus === "occupied").length;
  const availableCount = beds.filter((b) => b.occupancyStatus === "available").length;
  const cleaningCount = beds.filter((b) => b.occupancyStatus === "cleaning").length;

  const handleCreateFacility = async (e) => {
    e.preventDefault();
    if (!selectedHospitalId) return;
    setFeedback("");
    try {
      await hospitalApi.createFacility({ ...newFacility, hospitalId: selectedHospitalId });
      setNewFacility({ name: "", code: "", floorsCount: 4 });
      setFeedback("Facility created.");
      await loadTree(selectedHospitalId);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to create facility");
    }
  };

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    try {
      await hospitalApi.createRoom(newRoom);
      setNewRoom((prev) => ({ ...prev, roomNumber: "", name: "" }));
      setFeedback("Room created.");
      await loadTree(selectedHospitalId);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to create room");
    }
  };

  const handleCreateBed = async (e) => {
    e.preventDefault();
    try {
      await hospitalApi.createBed(newBed);
      setNewBed((prev) => ({ ...prev, bedNumber: "" }));
      setFeedback("Bed provisioned.");
      await loadTree(selectedHospitalId);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to create bed");
    }
  };

  const handleAssignStaff = async (e) => {
    e.preventDefault();
    try {
      await hospitalApi.assignStaffMembership({ ...staffForm, hospitalId: selectedHospitalId });
      setStaffForm({ userId: "", facilityRole: "front_desk", facilityId: "", isPrimary: true });
      setFeedback("Staff membership assigned.");
      await loadTree(selectedHospitalId);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to assign staff membership");
    }
  };

  const handleBedStatusCycle = async (bed) => {
    const next = bed.occupancyStatus === "cleaning" ? "available" : bed.occupancyStatus === "available" ? "maintenance" : "cleaning";
    try {
      await hospitalApi.updateBed(bed._id, { occupancyStatus: next });
      await loadTree(selectedHospitalId);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to update bed status");
    }
  };

  const handleCreateOrgHospital = async (e) => {
    e.preventDefault();
    try {
      const orgsRes = await hospitalApi.getOrganizations();
      let orgId = orgsRes.data?.[0]?._id;
      if (!orgId) {
        const createdOrg = await hospitalApi.createOrganization({
          name: `${newHospital.name} Network`,
          code: `ORG-${Date.now().toString(36).slice(-4).toUpperCase()}`,
          slug: `org-${Date.now().toString(36)}`,
        });
        orgId = createdOrg.data?._id;
      }
      const createdHosp = await hospitalApi.createHospital({
        organizationId: orgId,
        name: newHospital.name,
        code: newHospital.code,
        slug: newHospital.slug || newHospital.code.toLowerCase(),
        address: { city: newHospital.city },
      });
      setNewHospital({ name: "", code: "", slug: "", city: "" });
      await loadHospitals();
      if (createdHosp.data?._id) setSelectedHospitalId(createdHosp.data._id);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to create hospital");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">Multi-Hospital Architecture</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-950">Hospital & Facility Command</h1>
          <p className="mt-1 text-sm text-slate-600">
            Configure Organizations, Hospitals, Facilities, Departments, Wards, Rooms, Beds, and facility-scoped staff roles.
          </p>
        </div>
        <div className="flex max-w-full flex-wrap items-center gap-2">
          <select
            value={selectedHospitalId}
            onChange={(e) => setSelectedHospitalId(e.target.value)}
            className="min-w-0 max-w-full flex-1 rounded-control border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 sm:flex-initial"
          >
            <option value="">Select hospital...</option>
            {hospitals.map((h) => (
              <option key={h._id} value={h._id}>{h.name} ({h.code})</option>
            ))}
          </select>
          <Button variant="secondary" onClick={() => loadTree(selectedHospitalId)}>
            <RefreshCw size={15} /> Refresh
          </Button>
        </div>
      </div>

      {error && <div className="rounded-control border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">{error}</div>}
      {feedback && <div className="rounded-control border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-medium text-teal-800">{feedback}</div>}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          ["overview", "Hierarchy & Occupancy", Building2],
          ["layout", "Floor Layout Editor", Layers],
          ["beds", "Rooms & Bed Matrix", BedDouble],
          ["staff", "Facility Staff Roles", ShieldCheck],
          ["create", "Provision Campus", Plus],
        ].map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`inline-flex items-center gap-2 rounded-control px-3.5 py-2 text-xs font-bold transition ${
              activeTab === id ? "bg-navy-950 text-white" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {!selectedHospitalId && !loading && (
        <EmptyState
          title="No hospitals configured yet"
          description="Run migration 014 or switch to Provision Campus to create your first hospital campus."
        />
      )}

      {tree && activeTab === "overview" && (
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <Card className="p-6">
            <h2 className="text-base font-black text-slate-950">{tree.hospital?.name} — Campus Tree</h2>
            <p className="mt-1 text-xs text-slate-500">Organization: {tree.organization?.name || "Configured"}</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {[
                ["Facilities", tree.facilities?.length || 0],
                ["Departments", tree.departments?.length || 0],
                ["Wards", tree.wards?.length || 0],
                ["Rooms", tree.rooms?.length || 0],
                ["Total Beds", beds.length],
                ["Active Staff", memberships.length],
              ].map(([label, val]) => (
                <div key={label} className="rounded-control border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{label}</p>
                  <p className="mt-1 text-2xl font-black text-navy-950">{val}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 space-y-2.5">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">Configured Departments by Floor</h3>
              {(tree.departments || []).map((d) => (
                <div key={d._id} className="flex items-center justify-between rounded-control border border-slate-200 px-3.5 py-2.5 text-sm">
                  <div>
                    <p className="font-bold text-slate-900">{d.name} <span className="text-xs text-slate-500">({d.code})</span></p>
                    <p className="text-xs text-slate-500">{d.wing} · Floor {d.floorNumber}</p>
                  </div>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold capitalize text-slate-700">
                    {d.departmentType?.replace("_", " ")}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <div className="space-y-4">
            <OccupancyGauge
              label="Hospital Bed Utilization"
              occupied={occupiedCount}
              available={availableCount}
              cleaning={cleaningCount}
              total={beds.length}
            />
            <Card className="p-5">
              <h3 className="text-sm font-black text-slate-950">Add Pavilion / Facility</h3>
              <form onSubmit={handleCreateFacility} className="mt-3 space-y-3">
                <input required placeholder="Facility Name" value={newFacility.name} onChange={(e) => setNewFacility((f) => ({ ...f, name: e.target.value }))} className="w-full rounded-control border border-slate-200 px-3 py-2 text-sm" />
                <div className="grid grid-cols-2 gap-2">
                  <input required placeholder="Code (e.g. FAC-2)" value={newFacility.code} onChange={(e) => setNewFacility((f) => ({ ...f, code: e.target.value }))} className="w-full rounded-control border border-slate-200 px-3 py-2 text-sm" />
                  <input type="number" min="1" max="30" value={newFacility.floorsCount} onChange={(e) => setNewFacility((f) => ({ ...f, floorsCount: Number(e.target.value) }))} className="w-full rounded-control border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <Button type="submit" className="w-full"><Layers size={15} /> Create Facility</Button>
              </form>
            </Card>
          </div>
        </div>
      )}

      {tree && activeTab === "layout" && (
        <FacilityLayoutEditor tree={tree} onSaved={() => loadTree(selectedHospitalId)} />
      )}

      {tree && activeTab === "beds" && (
        <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
          <Card className="p-6">
            <h2 className="text-base font-black text-slate-950">Real-Time Bed Matrix</h2>
            <p className="mt-1 text-xs text-slate-500">Click an unoccupied bed badge to cycle cleaning / available / maintenance status.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {beds.map((bed) => (
                <button
                  key={bed._id}
                  type="button"
                  disabled={bed.occupancyStatus === "occupied"}
                  onClick={() => handleBedStatusCycle(bed)}
                  className={`rounded-control border p-3.5 text-left transition ${BED_STATUS_STYLE[bed.occupancyStatus] || "border-slate-200 bg-white"} ${bed.occupancyStatus === "occupied" ? "cursor-not-allowed opacity-90" : "hover:shadow-card"}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-black">{bed.bedNumber}</span>
                    <span className="text-[11px] font-bold uppercase tracking-wider">{bed.occupancyStatus}</span>
                  </div>
                  <p className="mt-1 text-xs opacity-80">{bed.bedType?.replace("_", " ")} · {bed.hasOxygenSupply ? "O2 Supply" : "Standard"}</p>
                </button>
              ))}
              {beds.length === 0 && <p className="col-span-full text-sm text-slate-500">No beds provisioned yet.</p>}
            </div>
          </Card>

          <div className="space-y-4">
            <Card className="p-5">
              <h3 className="text-sm font-black text-slate-950">Add Room</h3>
              <form onSubmit={handleCreateRoom} className="mt-3 space-y-2.5">
                <select required value={newRoom.departmentId} onChange={(e) => setNewRoom((r) => ({ ...r, departmentId: e.target.value }))} className="w-full rounded-control border border-slate-200 px-3 py-2 text-sm">
                  <option value="">Select department...</option>
                  {(tree.departments || []).map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
                </select>
                <select value={newRoom.wardId} onChange={(e) => setNewRoom((r) => ({ ...r, wardId: e.target.value }))} className="w-full rounded-control border border-slate-200 px-3 py-2 text-sm">
                  <option value="">Optional ward...</option>
                  {(tree.wards || []).map((w) => <option key={w._id} value={w._id}>{w.name}</option>)}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input required placeholder="Room #" value={newRoom.roomNumber} onChange={(e) => setNewRoom((r) => ({ ...r, roomNumber: e.target.value }))} className="rounded-control border border-slate-200 px-3 py-2 text-sm" />
                  <input required placeholder="Room Name" value={newRoom.name} onChange={(e) => setNewRoom((r) => ({ ...r, name: e.target.value }))} className="rounded-control border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <Button type="submit" className="w-full">Add Room</Button>
              </form>
            </Card>

            <Card className="p-5">
              <h3 className="text-sm font-black text-slate-950">Provision Bed</h3>
              <form onSubmit={handleCreateBed} className="mt-3 space-y-2.5">
                <select required value={newBed.roomId} onChange={(e) => setNewBed((b) => ({ ...b, roomId: e.target.value }))} className="w-full rounded-control border border-slate-200 px-3 py-2 text-sm">
                  <option value="">Select room...</option>
                  {(tree.rooms || []).map((r) => <option key={r._id} value={r._id}>{r.roomNumber} — {r.name}</option>)}
                </select>
                <input required placeholder="Bed # (e.g. 302-A)" value={newBed.bedNumber} onChange={(e) => setNewBed((b) => ({ ...b, bedNumber: e.target.value }))} className="w-full rounded-control border border-slate-200 px-3 py-2 text-sm" />
                <Button type="submit" className="w-full">Provision Bed</Button>
              </form>
            </Card>
          </div>
        </div>
      )}

      {tree && activeTab === "staff" && (
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <Card className="p-6">
            <h2 className="text-base font-black text-slate-950">Facility Staff Assignments</h2>
            <div className="mt-4 divide-y divide-slate-100">
              {memberships.map((m) => (
                <div key={m._id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-bold text-slate-900">{m.userId?.name || "Staff"} <span className="text-xs text-slate-500">({m.userId?.email})</span></p>
                    <p className="text-xs text-slate-500">{m.facilityRole} · {m.facilityId?.name || "All Hospital Facilities"}</p>
                  </div>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-bold uppercase text-slate-700">{m.status}</span>
                </div>
              ))}
              {memberships.length === 0 && <p className="py-6 text-sm text-slate-500">No facility staff memberships assigned yet.</p>}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-black text-slate-950">Assign Staff Facility Role</h3>
            <form onSubmit={handleAssignStaff} className="mt-3 space-y-3">
              <input required placeholder="Target User ObjectId" value={staffForm.userId} onChange={(e) => setStaffForm((s) => ({ ...s, userId: e.target.value }))} className="w-full rounded-control border border-slate-200 px-3 py-2 text-sm" />
              <select value={staffForm.facilityRole} onChange={(e) => setStaffForm((s) => ({ ...s, facilityRole: e.target.value }))} className="w-full rounded-control border border-slate-200 px-3 py-2 text-sm">
                {["hospital_admin", "facility_manager", "front_desk", "nurse", "lab_technician", "pharmacist", "attending_physician"].map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
              <select value={staffForm.facilityId} onChange={(e) => setStaffForm((s) => ({ ...s, facilityId: e.target.value }))} className="w-full rounded-control border border-slate-200 px-3 py-2 text-sm">
                <option value="">Hospital-wide scope</option>
                {(tree.facilities || []).map((f) => <option key={f._id} value={f._id}>{f.name}</option>)}
              </select>
              <Button type="submit" className="w-full"><UserPlus size={15} /> Assign Role</Button>
            </form>
          </Card>
        </div>
      )}

      {activeTab === "create" && (
        <Card className="max-w-xl p-6">
          <h2 className="text-base font-black text-slate-950">Provision New Hospital</h2>
          <form onSubmit={handleCreateOrgHospital} className="mt-4 space-y-3">
            <input required placeholder="Hospital Name" value={newHospital.name} onChange={(e) => setNewHospital((h) => ({ ...h, name: e.target.value }))} className="w-full rounded-control border border-slate-200 px-3 py-2 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <input required placeholder="Code (e.g. MC-WEST)" value={newHospital.code} onChange={(e) => setNewHospital((h) => ({ ...h, code: e.target.value }))} className="rounded-control border border-slate-200 px-3 py-2 text-sm" />
              <input placeholder="City" value={newHospital.city} onChange={(e) => setNewHospital((h) => ({ ...h, city: e.target.value }))} className="rounded-control border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <Button type="submit">Create Hospital</Button>
          </form>
        </Card>
      )}
    </div>
  );
}
