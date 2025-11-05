import React, { useEffect, useRef, useState } from "react";
import "./tooltip.scss";
import iconImg from "./toolTipIcon.svg";

export default function ToolTip({ title, message, defaultDirection = 1 }) {
  const [hovered, setHovered] = useState(false);
  const [direction, setDirection] = useState(1);
  let tipRef = useRef(null);

  useEffect(() => {
    if (!hovered) {
      return;
    }
    const rect = tipRef.current.getBoundingClientRect();
    let top = rect.top;
    let left = rect.left;
    let right = window.innerWidth - rect.left - rect.width;
    let bottom = window.innerHeight - rect.top - rect.height;

    if (top > 200 && right > 400) {
      setDirection(1);
      return;
    }

    if (top > 200 && left > 400) {
      setDirection(4);
      return;
    }

    if (bottom > 200 && right > 400) {
      setDirection(2);
      return;
    }
    if (bottom > 200 && left > 400) {
      setDirection(3);
      return;
    }

    setDirection(defaultDirection);
  }, [hovered]);

  return (
    <div
      className="tooltip"
      ref={tipRef}
      onMouseEnter={() => {
        setHovered(true);
      }}
      onMouseLeave={() => {
        setHovered(false);
      }}
    >
      <img src={iconImg} alt="" />
      <div className={`tooltip-message direction-${direction}`}>
        {title !== undefined && <div className="message-title">{title}</div>}
        <div className="message-content">{message}</div>
      </div>
      <div className="message-angle"></div>
    </div>
  );
}
