import { useCallback, useEffect, useState } from "react";
import { publicApi } from "../../api/publicApi";

export function useHomeData() {
  const [state, setState] = useState({
    loading: true,
    error: "",
    stats: null,
    featured: null,
    meta: null,
    seo: null,
    specialties: [],
    articles: [],
    testimonials: [],
    coverage: null,
    facilities: [],
  });

  const load = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: "" }));
    const results = await Promise.allSettled([
      publicApi.getHomeStats(),
      publicApi.getFeaturedDoctors(),
      publicApi.getSearchMeta(),
      publicApi.getHomeSeo(),
      publicApi.getSpecialties(),
      publicApi.getArticles({ limit: 3 }),
      publicApi.getTestimonials(),
      publicApi.getDoctorCoverage(),
      publicApi.getFacilities(),
    ]);

    const anyRejected = results.every((r) => r.status === "rejected");
    const [stats, featured, meta, seo, specialties, articles, testimonials, coverage, facilities] = results;

    setState({
      loading: false,
      error: anyRejected ? "Unable to connect to hospital directory." : "",
      stats: stats.status === "fulfilled" ? stats.value.data : null,
      featured: featured.status === "fulfilled" ? featured.value.data : null,
      meta: meta.status === "fulfilled" ? meta.value.data : null,
      seo: seo.status === "fulfilled" ? seo.value.data : null,
      specialties: specialties.status === "fulfilled" ? specialties.value.data?.specialties || [] : [],
      articles: articles.status === "fulfilled" ? articles.value.data?.articles || [] : [],
      testimonials: testimonials.status === "fulfilled" ? testimonials.value.data?.testimonials || [] : [],
      coverage: coverage.status === "fulfilled" ? coverage.value.data : null,
      facilities: facilities.status === "fulfilled" ? facilities.value.data?.facilities || [] : [],
    });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}
