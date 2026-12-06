"use client";
import { useEffect, useState } from "react";
import { copy } from "@/lib/ui";

export default function PickerListRecovery() {
  const [state, setState] = useState({ status: "loading", text: "", removeWinner: false });
  useEffect(() => {
    if (window.location.hostname !== "onlinenamepickertool.com") {
      setState({ status: "other-origin", text: "", removeWinner: false });
      return;
    }
    try {
      const saved = JSON.parse(localStorage.getItem("hatpull.picker"));
      setState({ status: "ready", text: typeof saved?.text === "string" ? saved.text : "", removeWinner: saved?.removeWinner === true });
    } catch {
      setState({ status: "unavailable", text: "", removeWinner: false });
    }
  }, []);

  return <section className="narrow panel stack" style={{ marginTop: 24 }}>
    <h1>Your saved name-picker list</h1>
    <p>The name picker now lives on Hatpull. This page only reads the list saved in this browser on the previous website. It does not upload, delete or change your saved names.</p>
    {state.status === "loading" && <p role="status">Checking this browser…</p>}
    {state.status === "other-origin" && <a className="btn" href="https://onlinenamepickertool.com/recover-picker-list">Open the previous website’s saved list</a>}
    {state.status === "ready" && (state.text ? <>
      <label htmlFor="recovered-names">Saved names</label>
      <textarea id="recovered-names" rows={10} readOnly value={state.text} onFocus={event => event.target.select()} />
      <p className="small">Remove the winner after each spin: {state.removeWinner ? "on" : "off"}. Choose the same setting in the new picker.</p>
      <button className="btn" type="button" onClick={() => copy(state.text)}>Copy saved names</button>
      <p>Open the picker below and paste your names into its Names box.</p>
    </> : <p>No saved names were found in this browser. Try the browser and device where you used the old picker.</p>)}
    {state.status === "unavailable" && <p>We couldn’t read a saved list. Try the browser and device where you last used the picker, with browser storage available.</p>}
    <a className="btn ghost" href="https://hatpull.com/name-picker?__hatpull_moved=1" target="_blank" rel="noopener">Open the name picker on Hatpull</a>
  </section>;
}
