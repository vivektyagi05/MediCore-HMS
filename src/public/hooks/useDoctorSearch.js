import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { publicApi } from "../../api/publicApi";
import { masterDataApi } from "../../api/masterDataApi";
import { patientWorkflowApi } from "../../api/patientWorkflowApi";

const FILTER_KEYS = [
  "specialization",
  "city",
  "state",
  "district",
  "mode",
  "language",
  "minExp",
  "maxFees",
  "minRating",
  "hospital",
  "availableToday",
  "availableTomorrow",
  "weekend",
  "emergency",
];

export function useDoctorSearch({ params, setParams, user, t }) {
  const [doctors, setDoctors] = useState([]);
  const [meta, setMeta] = useState({ languages: [] });
  const [master, setMaster] = useState({ specializations: [], states: [], districts: [], cities: [] });
  const [coverage, setCoverage] = useState({ states: [], districts: [], cities: [], totalDoctors: 0 });
  const [pagination, setPagination] = useState({ page: 1, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [metaError, setMetaError] = useState("");
  const [savedIds, setSavedIds] = useState([]);
  const [availability, setAvailability] = useState({});
  const requestIdRef = useRef(0);
  const coverageRequestIdRef = useRef(0);
  const abortRef = useRef(null);

  const filters = useMemo(
    () =>
      FILTER_KEYS.reduce((acc, key) => {
        acc[key] = params.get(key) || "";
        return acc;
      }, {}),
    [params],
  );

  const name = params.get("name") || "";
  const sort = params.get("sort") || "rating";
  const page = Number(params.get("page") || 1);
  const activeCount = Object.values(filters).filter(Boolean).length + (name ? 1 : 0);

  const findMasterId = useCallback((items, value) => {
    if (!value) return "";
    return items.find((item) => String(item.name || "").toLowerCase() === String(value).toLowerCase())?._id || "";
  }, []);

  const fetchDoctors = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const currentRequest = ++requestIdRef.current;

    setLoading(true);
    setError("");
    try {
      const query = { ...filters, name: name || undefined, sort, page, limit: 12 };
      const specializationId = findMasterId(master.specializations, filters.specialization);
      const stateId = findMasterId(master.states, filters.state);
      const districtId = findMasterId(master.districts, filters.district);
      const cityId = findMasterId(master.cities, filters.city);
      if (specializationId) { query.specializationMasterId = specializationId; delete query.specialization; }
      if (stateId) { query.stateMasterId = stateId; delete query.state; }
      if (districtId) { query.districtMasterId = districtId; delete query.district; }
      if (cityId) { query.cityMasterId = cityId; delete query.city; }

      const res = await publicApi.searchDoctors(query, { signal: controller.signal });
      if (currentRequest !== requestIdRef.current) return;
      setDoctors(res.data?.doctors || []);
      setPagination(res.data?.pagination || { page: 1, total: 0, pages: 1 });
    } catch (err) {
      if (err?.name === "CanceledError" || err?.code === "ERR_CANCELED") return;
      if (currentRequest === requestIdRef.current) {
        setDoctors([]);
        setError(t("p11.shared.doctorsLoadError"));
      }
    } finally {
      if (currentRequest === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [filters, name, sort, page, t, master, findMasterId]);

  useEffect(() => {
    let active = true;
    Promise.all([
      publicApi.getSearchMeta({ masterData: "false" }),
      masterDataApi.getSpecializations(),
      masterDataApi.getStates(),
    ])
      .then(([metaRes, specializations, states]) => {
        if (!active) return;
        setMeta({ languages: metaRes.data?.languages || [] });
        setMaster((curr) => ({
          ...curr,
          specializations: Array.isArray(specializations) ? specializations : [],
          states: Array.isArray(states) ? states : [],
        }));
        setMetaError("");
      })
      .catch(() => {
        if (active) setMetaError(t("p11.shared.filtersLoadError"));
      });

    if (user?.role === "patient") {
      patientWorkflowApi
        .getSavedDoctors()
        .then((r) => {
          if (active) {
            setSavedIds((r.data?.savedDoctors || []).map((item) => String(item.doctorId?._id || item.doctorId?.id || item.doctorId)));
          }
        })
        .catch(() => {});
    }

    return () => { active = false; };
  }, [user?.role, t]);

  useEffect(() => {
    let active = true;
    const stateId = findMasterId(master.states, filters.state);
    if (!stateId) {
      setMaster((curr) => ({ ...curr, districts: [], cities: [] }));
      return undefined;
    }
    masterDataApi
      .getDistricts(stateId)
      .then((districts) => { if (active) setMaster((curr) => ({ ...curr, districts, cities: [] })); })
      .catch(() => { if (active) setMetaError(t("p11.shared.filtersLoadError")); });
    return () => { active = false; };
  }, [filters.state, master.states, findMasterId, t]);

  useEffect(() => {
    let active = true;
    const districtId = findMasterId(master.districts, filters.district);
    if (!districtId) {
      setMaster((curr) => ({ ...curr, cities: [] }));
      return undefined;
    }
    masterDataApi
      .getCities(districtId)
      .then((cities) => { if (active) setMaster((curr) => ({ ...curr, cities })); })
      .catch(() => { if (active) setMetaError(t("p11.shared.filtersLoadError")); });
    return () => { active = false; };
  }, [filters.district, master.districts, findMasterId, t]);

  useEffect(() => {
    const currentReq = ++coverageRequestIdRef.current;
    const coverageFilters = { ...filters, state: undefined, district: undefined, name: name || undefined };
    publicApi
      .getDoctorCoverage(coverageFilters)
      .then((r) => {
        if (currentReq === coverageRequestIdRef.current) setCoverage(r.data || {});
      })
      .catch(() => {});
  }, [filters, name]);

  useEffect(() => {
    fetchDoctors();
    return () => abortRef.current?.abort();
  }, [fetchDoctors]);

  useEffect(() => {
    if (!doctors.length) {
      setAvailability({});
      return undefined;
    }
    let active = true;
    publicApi
      .getDoctorAvailability(doctors.map((d) => d.id))
      .then((res) => { if (active) setAvailability(res.data || {}); })
      .catch(() => { if (active) setAvailability({}); });
    return () => { active = false; };
  }, [doctors]);

  const updateFilter = useCallback(
    (key, value) => {
      const next = new URLSearchParams(params);
      if (value) next.set(key, value);
      else next.delete(key);
      if (key !== "page") next.delete("page");
      setParams(next);
    },
    [params, setParams],
  );

  const updateLocation = useCallback(
    (key, value) => {
      const next = new URLSearchParams(params);
      if (value) next.set(key, value);
      else next.delete(key);
      if (key === "state") { next.delete("district"); next.delete("city"); }
      if (key === "district") next.delete("city");
      next.delete("page");
      setParams(next);
    },
    [params, setParams],
  );

  const resetFilters = useCallback(() => setParams(new URLSearchParams()), [setParams]);

  const toggleSave = useCallback(
    async (doctorId) => {
      if (user?.role !== "patient") return;
      const key = String(doctorId);
      try {
        if (savedIds.includes(key)) {
          await patientWorkflowApi.removeSavedDoctor(doctorId);
          setSavedIds((ids) => ids.filter((x) => x !== key));
        } else {
          await patientWorkflowApi.saveDoctor({ doctorId });
          setSavedIds((ids) => [...ids, key]);
        }
      } catch {
        // Ignore if server rejects state mutation
      }
    },
    [user?.role, savedIds],
  );

  return {
    doctors,
    meta,
    master,
    coverage,
    pagination,
    loading,
    error,
    metaError,
    savedIds,
    availability,
    filters,
    name,
    sort,
    page,
    activeCount,
    updateFilter,
    updateLocation,
    resetFilters,
    toggleSave,
    retry: fetchDoctors,
  };
}
