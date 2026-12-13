import React from "react";
import { ChevronRight } from "lucide-react";
import { MODULES, useVictim } from "../../context/VictimContext.jsx";

export interface PageHeaderProps {
  routeId: string;
  titleId: string;
  title: string;
  intro?: string;
}

export function PageHeader({ routeId, titleId, title, intro }: PageHeaderProps) {
  const { navigate } = useVictim() as { navigate: (id: string) => void };
  const mod = MODULES.find((m: { id: string; group?: string }) => m.id === routeId);
  const group = mod?.group || "";

  return (
    <header className="page-header">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <a
          href="#overview"
          onClick={e => {
            e.preventDefault();
            navigate("overview");
          }}
        >
          Home
        </a>
        {group && (
          <>
            <ChevronRight size={14} strokeWidth={1.75} aria-hidden="true" />
            <span>{group}</span>
          </>
        )}
      </nav>
      <h1 id={titleId}>{title}</h1>
      {intro && <p className="lede">{intro}</p>}
    </header>
  );
}
