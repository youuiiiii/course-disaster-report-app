import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  subscribeToIncidents,
  subscribeToMyIncidents,
} from "../services/incidentService";
import type { IncidentReport } from "../types/incident";
import { useAuth } from "./AuthContext";

type IncidentList = {
  incidents: IncidentReport[];
  loading: boolean;
  /** The list may be old or empty because the phone has no connection. */
  offline: boolean;
  failed: boolean;
};

type IncidentsContextValue = IncidentList & {
  myIncidents: IncidentReport[];
};

const LOADING: IncidentList = {
  incidents: [],
  loading: true,
  offline: false,
  failed: false,
};

const IncidentsContext = createContext<IncidentsContextValue | null>(null);

/** One live list of reports for Home, Map, Incidents and Profile. */
export function IncidentsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const [list, setList] = useState<IncidentList>(LOADING);
  const [myIncidents, setMyIncidents] = useState<IncidentReport[]>([]);

  useEffect(() => {
    setList(LOADING);
    setMyIncidents([]);

    if (!uid) {
      return;
    }

    const unsubscribeList = subscribeToIncidents(
      (incidents, offline) => {
        setList({ incidents, offline, loading: false, failed: false });
      },
      (error) => {
        console.error("Incident list error:", error);
        setList((current) => ({ ...current, loading: false, failed: true }));
      }
    );
    const unsubscribeMine = subscribeToMyIncidents(
      uid,
      setMyIncidents,
      (error) => console.error("My reports error:", error)
    );

    return () => {
      unsubscribeList();
      unsubscribeMine();
    };
  }, [uid]);

  const value = useMemo(() => ({ ...list, myIncidents }), [list, myIncidents]);

  return (
    <IncidentsContext.Provider value={value}>
      {children}
    </IncidentsContext.Provider>
  );
}

export function useIncidents() {
  const context = useContext(IncidentsContext);

  if (!context) {
    throw new Error("useIncidents must be used inside IncidentsProvider");
  }

  return context;
}
