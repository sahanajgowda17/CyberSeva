import React from "react";
import { VictimProvider, useVictim } from "./context/VictimContext.jsx";
import { Shell } from "./components/Shell.jsx";
import { Overview } from "./components/Overview.jsx";
import { Companion } from "./components/Companion.jsx";
import { Analyzer } from "./components/Analyzer.jsx";
import { Journey } from "./components/Journey.jsx";
import { Verify } from "./components/Verify.jsx";
import { Timeline } from "./components/Timeline.jsx";
import { Recovery } from "./components/Recovery.jsx";
import { SecondScam } from "./components/SecondScam.jsx";
import { Family } from "./components/Family.jsx";
import { Simulator } from "./components/Simulator.jsx";

function ModuleRouter() {
  const { route } = useVictim();
  switch (route) {
    case "companion":
      return <Companion />;
    case "analyze":
      return <Analyzer />;
    case "journey":
      return <Journey />;
    case "verify":
      return <Verify />;
    case "timeline":
      return <Timeline />;
    case "recovery":
      return <Recovery />;
    case "second":
      return <SecondScam />;
    case "family":
      return <Family />;
    case "simulate":
      return <Simulator />;
    case "overview":
    default:
      return <Overview />;
  }
}

export default function App() {
  return (
    <VictimProvider>
      <Shell>
        <ModuleRouter />
      </Shell>
    </VictimProvider>
  );
}
