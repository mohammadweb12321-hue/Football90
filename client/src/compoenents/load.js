import { useEffect, useState } from "react";
import Loader from "../compoenents/loader";
import "./loader.css";

export default function Page() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  useEffect(() => {
    let alive = true;

    async function fetchData() {
      try {
        const res = await fetch("/api/something");
        const json = await res.json();
        if (alive) setData(json);
      } catch (e) {
        // اینجا می‌تونی error UI هم اضافه کنی
      } finally {
        if (alive) setLoading(false);
      }
    }

    fetchData();
    return () => { alive = false; };
  }, []);

  if (loading) return <Loader />;

  return <div>{data ? "Loaded!" : "No data"}</div>;
}

