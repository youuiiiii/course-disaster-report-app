import { type Href, Redirect } from "expo-router";

import { useAuth } from "@/contexts/AuthContext";
import IncidentDetailScreen from "@/features/incident/detail/IncidentDetailScreen";

export default function IncidentRoute() {
  const { user, loading } = useAuth();

  if (!loading && !user) {
    return <Redirect href={"/login" as Href} />;
  }

  return user ? <IncidentDetailScreen /> : null;
}
