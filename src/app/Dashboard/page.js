"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import APIMetrics from '@/Components/APIMetrics/page';
import ApiTestPage from '@/Components/ApiTestPage/page';
import Header from '@/Components/Header/page';
import Sidebar from '@/Components/Sidebar';

const MIN = 8; // minimum % width for any pane

function clamp(v, min, max) {
  return Math.min(Math.max(v, min), max);
}

export default function Dashboard() {
  const [left, setLeft] = useState(15); // Sidebar %
  const [mid, setMid] = useState(50);  // ApiTestPage %

  // Right fills the remainder; kept >= MIN by clamping left/mid while dragging
  const right = 100 - left - mid;

  const containerRef = useRef(null);
  const [drag, setDrag] = useState(null); // 'left' (between Sidebar & Mid) or 'mid' (between Mid & Right)
  const start = useRef({ x: 0, left: 0, mid: 0 });

  const beginDrag = (which) => (e) => {
    e.preventDefault();
    start.current = { x: e.clientX, left, mid };
    setDrag(which);
    // Helps on some browsers to keep events captured during drag
    e.target.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = useCallback((e) => {
    if (!drag || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const deltaPx = e.clientX - start.current.x;
    const deltaPct = (deltaPx / rect.width) * 100;

    if (drag === "left") {
      // Keep right >= MIN -> left <= 100 - MIN - mid
      const maxLeft = 100 - MIN - mid;
      const nextLeft = clamp(start.current.left + deltaPct, MIN, maxLeft);
      setLeft(nextLeft);
    } else if (drag === "mid") {
      // Keep right >= MIN -> mid <= 100 - left - MIN
      const maxMid = 100 - left - MIN;
      const nextMid = clamp(start.current.mid + deltaPct, MIN, maxMid);
      setMid(nextMid);
    }
  }, [drag, left, mid]);

  const endDrag = useCallback(() => setDrag(null), []);

  useEffect(() => {
    if (!drag) return;
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", endDrag);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", endDrag);
    };
  }, [drag, onPointerMove, endDrag]);

  // Shared style for vertical resize handles
  const handleStyle = {
    width: 2,
    cursor: "ew-resize",
    touchAction: "none",
    background: "transparent",
    borderLeft: "1px solid #343434ff",
    borderRight: "1px solid #1f2937",
  };

  return (
    <main>
      <Header />

      <div
        ref={containerRef}
        style={{
          display: "flex",
          width: "100%",
           // tweak to your header height
          background: "grey",
          overflow: "hidden",
          userSelect: drag ? "none" : "auto",
          
        }}
      >
        {/* Left pane */}
        <div style={{ display: "flex", flexBasis: `${left}%`, flexShrink: 0, minWidth: 200, background: "#111", }}>
          <Sidebar />
        </div>

        {/* Handle between Left and Middle */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize sidebar"
          onPointerDown={beginDrag("left")}
          style={handleStyle}
          title="Drag to resize"
        />

        {/* Middle pane */}
        <div style={{ display: "flex", flexBasis: `${mid}%`, flexShrink: 0, minWidth: 0, background: "#fff" }}>
          <ApiTestPage />
        </div>

        {/* Handle between Middle and Right */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize middle panel"
          onPointerDown={beginDrag("mid")}
          style={handleStyle}
          title="Drag to resize"
        />

        {/* Right pane */}
        <div style={{ display: "flex", flexBasis: `${right}%`, flexShrink: 0, minWidth: 0, background: "#fff" }}>
          <APIMetrics />
        </div>
      </div>
    </main>
  );
}
